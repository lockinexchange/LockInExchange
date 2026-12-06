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
    description: 'Clean condition with original carry case and charging cable. Ready for face-to-face exchange at Patan market.',
    categorySlug: 'electronics-technology',
    condition: 'Very Good',
    city: 'Kathmandu',
    ownershipDeclared: true,
    reasonForSubmission: 'Prefer in-person inspection and exchange at EX Changeable Kathmandu.',
    allocatedEventTitle: 'EX Changeable Kathmandu — Household & Tech Market',
    storageLocationPrivate: 'Vault Rack B-04 (Restricted)',
    status: 'allocated_to_event',
    custodyHistory: [
      {
        id: 'ce-1',
        fromStatus: null,
        toStatus: 'submission_requested',
        actorId: 'usr-aarav',
        actorRole: 'owner',
        note: 'Online submission request received',
        timestamp: '2026-11-28T09:00:00Z',
      },
      {
        id: 'ce-2',
        fromStatus: 'submission_requested',
        toStatus: 'approved',
        actorId: 'staff-vault-1',
        actorRole: 'vault_manager',
        note: 'Approved for drop-off intake',
        timestamp: '2026-11-29T10:00:00Z',
      },
      {
        id: 'ce-3',
        fromStatus: 'approved',
        toStatus: 'physically_received',
        actorId: 'staff-inv-1',
        actorRole: 'vault_inventory_officer',
        note: 'Physically received, inspected, QR tagged VLT-INV-KTM901',
        timestamp: '2026-11-30T14:00:00Z',
      },
      {
        id: 'ce-4',
        fromStatus: 'stored',
        toStatus: 'allocated_to_event',
        actorId: 'staff-vault-1',
        actorRole: 'vault_manager',
        note: 'Allocated to EX Changeable Kathmandu',
        timestamp: '2026-12-01T11:00:00Z',
      },
    ],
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

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get('scope') || 'public';
  const ownerId = req.nextUrl.searchParams.get('ownerId');

  if (scope === 'admin') {
    const admin = await getServerAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ items: vaultStore });
  }

  if (scope === 'mine' && ownerId) {
    const mine = vaultStore
      .filter((v) => v.ownerId === ownerId)
      .map(({ storageLocationPrivate: _hidden, ...safe }) => safe);
    return NextResponse.json({ items: mine });
  }

  // Public view: ONLY items physically received/stored/allocated, with private storage & owner PII stripped
  const publicItems = vaultStore
    .filter((v) => ['stored', 'allocated_to_event'].includes(v.status))
    .map(({ storageLocationPrivate: _hidden, ownerId: _oid, ...safe }) => safe);

  return NextResponse.json({ items: publicItems });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    assertNoMonetaryFields(body);

    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const categorySlug = String(body.categorySlug || 'miscellaneous');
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

    const now = new Date().toISOString();
    const submission: VaultSubmission = {
      id: `vlt-${Date.now()}`,
      submissionRef: generateVaultSubmissionRef(),
      inventoryStream:
        body.inventoryStream === 'giving_inventory' ? 'giving_inventory' : 'exchange_inventory',
      ownerId: String(body.ownerId || 'usr-aarav'),
      ownerName: String(body.ownerName || 'Aarav Shrestha'),
      title,
      description,
      categorySlug,
      condition,
      city,
      ownershipDeclared: true,
      reasonForSubmission: reasonForSubmission || 'Requesting display at upcoming EX Changeable event',
      preferredEventSlug: body.preferredEventSlug ? String(body.preferredEventSlug) : undefined,
      status: 'submission_requested',
      custodyHistory: [
        {
          id: `ce-${Date.now()}`,
          fromStatus: null,
          toStatus: 'submission_requested',
          actorId: String(body.ownerId || 'usr-aarav'),
          actorRole: 'owner',
          note: 'Online submission request created (not yet physically received)',
          timestamp: now,
        },
      ],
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
  const admin = await getServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json()) as {
    id: string;
    nextStatus: VaultStatus;
    actorId?: string;
    actorRole?: AdminRole | 'owner';
    note?: string;
    allocatedEventTitle?: string;
    storageLocationPrivate?: string;
  };

  const item = vaultStore.find((v) => v.id === body.id);
  if (!item) {
    return NextResponse.json({ error: 'Vault submission not found' }, { status: 404 });
  }

  const effectiveRoles: AdminRole[] = admin.roles?.length ? admin.roles : ['super_admin'];
  const needsIntake = ['physically_received', 'inspected', 'stored', 'exchanged', 'returned_to_owner'].includes(
    body.nextStatus
  );
  const allowed = needsIntake
    ? hasPermission(effectiveRoles, 'vault:intake')
    : hasPermission(effectiveRoles, 'vault:review') || hasPermission(effectiveRoles, 'vault:allocate');
  if (!allowed) {
    return NextResponse.json(
      { error: `Not authorized for Vault transition to "${body.nextStatus}".` },
      { status: 403 }
    );
  }

  if (!canTransitionVaultStatus(item.status, body.nextStatus)) {
    return NextResponse.json(
      { error: `Invalid Vault transition from "${item.status}" to "${body.nextStatus}".` },
      { status: 400 }
    );
  }

  const prev = item.status;
  item.status = body.nextStatus;
  item.updatedAt = new Date().toISOString();

  if (body.nextStatus === 'physically_received' && !item.inventoryId) {
    const gen = generateVaultInventoryId();
    item.inventoryId = gen.inventoryId;
    item.qrCodeRef = gen.qrCodeRef;
    item.storageLocationPrivate = body.storageLocationPrivate || 'Vault Storage Zone A';
  }

  if (body.nextStatus === 'allocated_to_event' && body.allocatedEventTitle) {
    item.allocatedEventTitle = body.allocatedEventTitle;
  }

  item.custodyHistory.push({
    id: `ce-${Date.now()}`,
    fromStatus: prev,
    toStatus: body.nextStatus,
    actorId: body.actorId || 'staff',
    actorRole: body.actorRole || 'vault_manager',
    note: body.note || `Transitioned to ${body.nextStatus}`,
    timestamp: item.updatedAt,
  });

  return NextResponse.json({ item });
}
