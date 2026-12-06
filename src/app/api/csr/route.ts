import { NextRequest, NextResponse } from 'next/server';
import { CsrCampaign, INITIAL_CSR_CAMPAIGNS } from '@/lib/csr/campaigns';
import { hasPermission } from '@/lib/auth/rbac';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { AdminRole } from '@/lib/types';

const globalForCsr = globalThis as unknown as { __csrCampaigns?: CsrCampaign[] };
const csrStore: CsrCampaign[] = globalForCsr.__csrCampaigns ?? [...INITIAL_CSR_CAMPAIGNS];
if (process.env.NODE_ENV !== 'production') {
  globalForCsr.__csrCampaigns = csrStore;
}

export async function GET() {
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
    return NextResponse.json({ error: 'Title, description, and location are required.' }, { status: 400 });
  }

  const created: CsrCampaign = {
    id: `csr-${Date.now()}`,
    slug: body.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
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
