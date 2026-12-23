import { NextRequest, NextResponse } from 'next/server';
import {
  canTransitionVaultStatus,
  generateVaultInventoryId,
  generateVaultSubmissionRef,
  VaultStatus,
  VaultSubmission,
} from '@/lib/vault/state-machine';
import { assertNoMonetaryFields } from '@/lib/validation/no-cash';
import { hasPermission } from '@/lib/auth/rbac';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { requireAuthenticatedUser } from '@/lib/auth/user-session';
import { recordSecurityAudit } from '@/lib/auth/audit';
import { sbRest } from '@/lib/supabase/server-rest';
import { AdminRole } from '@/lib/types';

const SEED_VAULT_ITEMS: VaultSubmission[] = [
  {
    id: 'vlt-1',
    submissionRef: 'VLT-SUB-104821',
    inventoryId: 'VLT-INV-KTM901',
    qrCodeRef: 'QR:VLT-INV-KTM901',
    ownerId: 'usr-aarav',
    ownerName: 'Aarav Shrestha',
    title: 'Sony WH-1000XM4 Noise-Cancelling Headphones',
    description:
      'Clean condition with original carry case and charging cable. Ready for face-to-face exchange at Patan market.',
    categorySlug: 'electronics-technology',
    condition: 'Very Good',
    city: 'Kathmandu',
    ownershipDeclared: true,
    reasonForSubmission: 'Prefer in-person inspection and exchange at EX Changeable Kathmandu.',
    allocatedEventTitle: 'EX Changeable Kathmandu — Household & Tech Market',
    storageLocationPrivate: 'Vault Rack B-04 (Restricted)',
    status: 'allocated_to_event',
    custodyHistory: [],
    createdAt: '2026-11-28T09:00:00Z',
    updatedAt: '2026-12-01T11:00:00Z',
  },
];

const IS_TEST_ENV = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
const globalForVault = globalThis as unknown as { __vaultItems?: VaultSubmission[] };
const vaultStore: VaultSubmission[] =
  globalForVault.__vaultItems ?? (IS_TEST_ENV ? [...SEED_VAULT_ITEMS] : []);
if (process.env.NODE_ENV !== 'production') {
  globalForVault.__vaultItems = vaultStore;
}

interface DbVaultRow {
  id: string;
  submission_ref: string;
  inventory_id: string | null;
  qr_code_ref: string | null;
  owner_id: string | null;
  title: string;
  description: string;
  condition: string | null;
  city: string;
  ownership_declared: boolean;
  reason_for_submission: string | null;
  storage_location_private: string | null;
  status: VaultStatus;
  created_at: string;
  updated_at: string;
}

function mapVaultRow(r: DbVaultRow): VaultSubmission {
  return {
    id: r.id,
    submissionRef: r.submission_ref,
    inventoryId: r.inventory_id || undefined,
    qrCodeRef: r.qr_code_ref || undefined,
    ownerId: r.owner_id || 'community-member',
    ownerName: 'Babbal Member',
    title: r.title,
    description: r.description,
    categorySlug: 'miscellaneous',
    condition: r.condition || 'Good',
    city: r.city,
    ownershipDeclared: Boolean(r.ownership_declared),
    reasonForSubmission: r.reason_for_submission || '',
    storageLocationPrivate: r.storage_location_private || undefined,
    status: r.status,
    custodyHistory: [],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get('scope') || 'public';

  if (scope === 'admin') {
    const admin = await getServerAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const canViewVault =
      hasPermission(admin.roles, 'vault:review') ||
      hasPermission(admin.roles, 'vault:intake') ||
      hasPermission(admin.roles, 'vault:allocate');
    if (!canViewVault) {
      return NextResponse.json({ error: 'Forbidden: missing Vault permission.' }, { status: 403 });
    }
    const dbRes = await sbRest('vault_submissions?select=*&order=created_at.desc');
    if (dbRes && dbRes.ok) {
      const rows = (await dbRes.json()) as DbVaultRow[];
      return NextResponse.json({ items: rows.map(mapVaultRow) });
    }
    return NextResponse.json({ items: vaultStore });
  }

  if (scope === 'mine') {
    const auth = await requireAuthenticatedUser(req);
    if (auth.errorResponse) return auth.errorResponse;
    const verifiedOwnerId = auth.user.id;
    const dbRes = await sbRest(
      `vault_submissions?select=*&owner_id=eq.${encodeURIComponent(verifiedOwnerId)}&order=created_at.desc`
    );
    if (dbRes && dbRes.ok) {
      const rows = (await dbRes.json()) as DbVaultRow[];
      const mine = rows.map(mapVaultRow).map(({ storageLocationPrivate: _h, ...safe }) => safe);
      return NextResponse.json({ items: mine });
    }
    const mine = vaultStore
      .filter((v) => v.ownerId === verifiedOwnerId)
      .map(({ storageLocationPrivate: _hidden, ...safe }) => safe);
    return NextResponse.json({ items: mine });
  }

  const dbRes = await sbRest(
    'vault_submissions?select=*&status=in.(stored,allocated_to_event)&order=created_at.desc'
  );
  if (dbRes && dbRes.ok) {
    const rows = (await dbRes.json()) as DbVaultRow[];
    const publicItems = rows
      .map(mapVaultRow)
      .map(({ storageLocationPrivate: _h, ownerId: _o, ...safe }) => safe);
    return NextResponse.json({ items: publicItems });
  }

  const publicItems = vaultStore
    .filter((v) => ['stored', 'allocated_to_event'].includes(v.status))
    .map(({ storageLocationPrivate: _hidden, ownerId: _oid, ...safe }) => safe);
  return NextResponse.json({ items: publicItems });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    assertNoMonetaryFields(body);

    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const condition = String(body.condition || 'Good');
    const city = String(body.city || 'Kathmandu');
    const ownershipDeclared = Boolean(body.ownershipDeclared);
    const reasonForSubmission = String(body.reasonForSubmission || '').trim();

    if (title.length < 3 || description.length < 10) {
      return NextResponse.json(
        { error: 'Please provide a descriptive item title and description.' },
        { status: 400 }
      );
    }
    if (!ownershipDeclared) {
      return NextResponse.json(
        { error: 'You must declare ownership and accept Exchange Vault submission terms.' },
        { status: 400 }
      );
    }

    const submissionRef = generateVaultSubmissionRef();
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const ownerUuid = uuidRe.test(user.id) ? user.id : null;

    const dbRes = await sbRest('vault_submissions', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        submission_ref: submissionRef,
        owner_id: ownerUuid,
        title,
        description,
        condition,
        city,
        ownership_declared: true,
        reason_for_submission:
          reasonForSubmission || 'Requesting display at upcoming EX Changeable event',
        status: 'submission_requested',
      }),
    });

    if (dbRes) {
      if (!dbRes.ok) {
        const err = await dbRes.json().catch(() => ({}));
        return NextResponse.json(
          { error: err?.message || 'Vault submission failed.' },
          { status: 400 }
        );
      }
      const rows = (await dbRes.json()) as DbVaultRow[];
      const created = rows[0];
      await sbRest('vault_custody_logs', {
        method: 'POST',
        body: JSON.stringify({
          vault_submission_id: created.id,
          from_status: null,
          to_status: 'submission_requested',
          actor_id: ownerUuid,
          actor_role: 'owner',
          note: 'Online submission request created (not yet physically received)',
        }),
      });
      return NextResponse.json(
        {
          submission: mapVaultRow(created),
          notice:
            'Vault submission request received. This is a request for review—not automatic acceptance or physical custody.',
        },
        { status: 201 }
      );
    }

    const now = new Date().toISOString();
    const submission: VaultSubmission = {
      id: `vlt-${Date.now()}`,
      submissionRef,
      inventoryStream:
        body.inventoryStream === 'giving_inventory' ? 'giving_inventory' : 'exchange_inventory',
      ownerId: user.id,
      ownerName: user.displayName,
      title,
      description,
      categorySlug: String(body.categorySlug || 'miscellaneous'),
      condition,
      city,
      ownershipDeclared: true,
      reasonForSubmission: reasonForSubmission || 'Requesting display at upcoming EX Changeable event',
      status: 'submission_requested',
      custodyHistory: [],
      createdAt: now,
      updatedAt: now,
    };
    vaultStore.unshift(submission);
    return NextResponse.json(
      {
        submission,
        notice:
          'Vault submission request received. This is a request for review—not automatic acceptance or physical custody.',
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Vault submission failed' },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    id: string;
    nextStatus: VaultStatus;
    note?: string;
    allocatedEventTitle?: string;
    storageLocationPrivate?: string;
  };

  const admin = await getServerAdminSession();
  const memberAuth = admin ? null : await requireAuthenticatedUser(req);

  if (!admin && memberAuth?.errorResponse) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (admin) {
    if (!admin.roles?.length) {
      return NextResponse.json({ error: 'Forbidden: no admin roles assigned.' }, { status: 403 });
    }
    const effectiveRoles: AdminRole[] = admin.roles;
    const needsIntake = [
      'physically_received',
      'inspected',
      'stored',
      'exchanged',
      'returned_to_owner',
    ].includes(body.nextStatus);
    const allowed = needsIntake
      ? hasPermission(effectiveRoles, 'vault:intake')
      : hasPermission(effectiveRoles, 'vault:review') || hasPermission(effectiveRoles, 'vault:allocate');
    if (!allowed) {
      return NextResponse.json(
        { error: `Not authorized for Vault transition to "${body.nextStatus}".` },
        { status: 403 }
      );
    }
  } else if (body.nextStatus !== 'withdrawn') {
    return NextResponse.json(
      { error: 'Forbidden: only Vault staff can perform custody transitions.' },
      { status: 403 }
    );
  }

  const getRes = await sbRest(`vault_submissions?id=eq.${encodeURIComponent(body.id)}&select=*`);
  if (getRes) {
    const existingRows = getRes.ok ? ((await getRes.json()) as DbVaultRow[]) : [];
    const existing = existingRows[0];
    if (!existing) {
      return NextResponse.json({ error: 'Vault submission not found' }, { status: 404 });
    }
    if (!admin && memberAuth?.user && existing.owner_id !== memberAuth.user.id) {
      return NextResponse.json({ error: 'Forbidden: you can only withdraw your own Vault submission.' }, { status: 403 });
    }
    if (!canTransitionVaultStatus(existing.status, body.nextStatus)) {
      return NextResponse.json(
        { error: `Invalid Vault transition from "${existing.status}" to "${body.nextStatus}".` },
        { status: 400 }
      );
    }

    const patch: Record<string, unknown> = {
      status: body.nextStatus,
      updated_at: new Date().toISOString(),
    };
    if (body.nextStatus === 'physically_received' && !existing.inventory_id) {
      const gen = generateVaultInventoryId();
      patch.inventory_id = gen.inventoryId;
      patch.qr_code_ref = gen.qrCodeRef;
      patch.storage_location_private = body.storageLocationPrivate || 'Vault Storage Zone A';
    }

    const updRes = await sbRest(`vault_submissions?id=eq.${encodeURIComponent(body.id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patch),
    });
    const updatedRows = updRes && updRes.ok ? ((await updRes.json()) as DbVaultRow[]) : [];
    await sbRest('vault_custody_logs', {
      method: 'POST',
      body: JSON.stringify({
        vault_submission_id: existing.id,
        from_status: existing.status,
        to_status: body.nextStatus,
        actor_role: admin ? admin.roles[0] : 'owner',
        note:
          body.note ||
          `Transitioned to ${body.nextStatus} by ${admin ? admin.email : memberAuth?.user?.email || 'owner'}`,
      }),
    });
    await recordSecurityAudit({
      actorId: admin?.userId || memberAuth?.user?.id,
      actorEmail: admin?.email || memberAuth?.user?.email,
      actorRole: admin ? admin.roles[0] : 'owner',
      action: 'vault.status_changed',
      targetType: 'vault_submission',
      targetId: existing.id,
      metadata: { from: existing.status, to: body.nextStatus },
    });
    return NextResponse.json({ item: mapVaultRow(updatedRows[0] || existing) });
  }

  const item = vaultStore.find((v) => v.id === body.id);
  if (!item) {
    return NextResponse.json({ error: 'Vault submission not found' }, { status: 404 });
  }
  if (!admin && memberAuth?.user && item.ownerId !== memberAuth.user.id) {
    return NextResponse.json({ error: 'Forbidden: you can only withdraw your own Vault submission.' }, { status: 403 });
  }
  if (!canTransitionVaultStatus(item.status, body.nextStatus)) {
    return NextResponse.json(
      { error: `Invalid Vault transition from "${item.status}" to "${body.nextStatus}".` },
      { status: 400 }
    );
  }
  item.status = body.nextStatus;
  item.updatedAt = new Date().toISOString();
  return NextResponse.json({ item });
}
