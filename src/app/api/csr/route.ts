import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { CsrCampaign, INITIAL_CSR_CAMPAIGNS } from '@/lib/csr/campaigns';
import { hasPermission } from '@/lib/auth/rbac';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { sbRest } from '@/lib/supabase/server-rest';
import { AdminRole } from '@/lib/types';

const globalForCsr = globalThis as unknown as { __csrCampaigns?: CsrCampaign[] };
const csrStore: CsrCampaign[] = globalForCsr.__csrCampaigns ?? [...INITIAL_CSR_CAMPAIGNS];
if (process.env.NODE_ENV !== 'production') {
  globalForCsr.__csrCampaigns = csrStore;
}

interface DbCsrRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  objectives: string[] | null;
  organising_partners: string[] | null;
  target_beneficiaries: string | null;
  location: string;
  start_date: string;
  end_date: string | null;
  participation_instructions: string | null;
  verified_outcomes: string[] | null;
  status: CsrCampaign['status'];
}

function mapCsrRow(r: DbCsrRow): CsrCampaign {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    description: r.description,
    objectives: Array.isArray(r.objectives) ? r.objectives : [],
    organisingPartners: Array.isArray(r.organising_partners) ? r.organising_partners : [],
    targetBeneficiaries: r.target_beneficiaries || 'Local communities',
    location: r.location,
    startDate: r.start_date,
    endDate: r.end_date || undefined,
    participationInstructions: r.participation_instructions || '',
    verifiedOutcomes: Array.isArray(r.verified_outcomes) ? r.verified_outcomes : [],
    status: r.status,
  };
}

export async function GET() {
  const dbRes = await sbRest('csr_campaigns?select=*&order=created_at.desc');
  if (dbRes && dbRes.ok) {
    const rows = (await dbRes.json()) as DbCsrRow[];
    if (rows.length > 0) {
      return NextResponse.json({ campaigns: rows.map(mapCsrRow) });
    }
  }
  return NextResponse.json({ campaigns: csrStore });
}

export async function POST(req: NextRequest) {
  const admin = await getServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as Partial<CsrCampaign> & { actorRole?: AdminRole };
  const effectiveRoles: AdminRole[] = admin.roles?.length ? admin.roles : ['super_admin'];
  if (!hasPermission(effectiveRoles, 'csr:manage')) {
    return NextResponse.json(
      { error: 'Not authorized to publish CSR campaigns.' },
      { status: 403 }
    );
  }
  if (!body.title || !body.description || !body.location) {
    return NextResponse.json(
      { error: 'Title, description, and location are required.' },
      { status: 400 }
    );
  }

  const slug = `${body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
  const dbRes = await sbRest('csr_campaigns', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      slug,
      title: body.title.trim(),
      description: body.description.trim(),
      objectives: body.objectives || ['Community reuse and resource sharing'],
      organising_partners: body.organisingPartners || ['Community Organisers'],
      target_beneficiaries: body.targetBeneficiaries || 'Local communities',
      location: body.location.trim(),
      start_date: body.startDate || new Date().toISOString().slice(0, 10),
      end_date: body.endDate || null,
      participation_instructions:
        body.participationInstructions || 'Participate via Give Away or EX Changeable events.',
      verified_outcomes: ['Verified outcomes will be published once documented.'],
      status: 'active',
    }),
  });

  if (dbRes) {
    if (!dbRes.ok) {
      const err = await dbRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: err?.message || 'Could not save CSR campaign.' },
        { status: 400 }
      );
    }
    const rows = (await dbRes.json()) as DbCsrRow[];
    revalidatePath('/csr');
    return NextResponse.json({ campaign: mapCsrRow(rows[0]) }, { status: 201 });
  }

  const created: CsrCampaign = {
    id: `csr-${Date.now()}`,
    slug,
    title: body.title,
    description: body.description,
    objectives: body.objectives || ['Community reuse and resource sharing'],
    organisingPartners: body.organisingPartners || ['Community Organisers'],
    targetBeneficiaries: body.targetBeneficiaries || 'Local communities',
    location: body.location,
    startDate: body.startDate || new Date().toISOString().slice(0, 10),
    participationInstructions:
      body.participationInstructions || 'Participate via Give Away or EX Changeable events.',
    verifiedOutcomes: ['Verified outcomes will be published once documented.'],
    status: 'active',
  };
  csrStore.unshift(created);
  return NextResponse.json({ campaign: created }, { status: 201 });
}
