import { NextRequest, NextResponse } from 'next/server';
import { hasPermission } from '@/lib/auth/rbac';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { AdminRole } from '@/lib/types';
import { SchoolApplication, SchoolAppStatus } from '@/lib/schools/types';

const SEED_SCHOOL_APPS: SchoolApplication[] = [
  {
    id: 'sch-1',
    schoolName: 'Patan Community Secondary School',
    schoolType: 'Secondary School',
    city: 'Lalitpur',
    countryCode: 'NP',
    officialEmailPrivate: 'coordinator@patan-school.edu.np',
    principalName: 'Dr. Ramesh Maharjan',
    coordinatorName: 'Sunita Shrestha',
    estimatedStudents: 420,
    proposedActivities: 'Term-end textbook & stationery swap + sports gear club',
    safeguardingConsent: true,
    status: 'active',
    createdAt: '2026-11-20T08:00:00Z',
    updatedAt: '2026-11-25T10:00:00Z',
  },
];

const IS_TEST_ENV = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
const globalForSchools = globalThis as unknown as { __schoolApps?: SchoolApplication[] };
const schoolAppsStore: SchoolApplication[] =
  globalForSchools.__schoolApps ?? (IS_TEST_ENV ? [...SEED_SCHOOL_APPS] : []);
if (process.env.NODE_ENV !== 'production') {
  globalForSchools.__schoolApps = schoolAppsStore;
}

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get('scope') || 'public';
  if (scope === 'admin') {
    const admin = await getServerAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ applications: schoolAppsStore });
  }
  // Public view strips private email/contact details
  const publicSchools = schoolAppsStore
    .filter((s) => s.status === 'active' || s.status === 'approved')
    .map(({ officialEmailPrivate: _private, ...safe }) => safe);
  return NextResponse.json({ schools: publicSchools });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Record<string, unknown>;
  const schoolName = String(body.schoolName || '').trim();
  const officialEmail = String(body.officialEmail || '').trim();
  const coordinatorName = String(body.coordinatorName || '').trim();
  const safeguardingConsent = Boolean(body.safeguardingConsent);

  if (!schoolName || !officialEmail || !coordinatorName) {
    return NextResponse.json(
      { error: 'School name, official email, and campaign coordinator are required.' },
      { status: 400 }
    );
  }
  if (!safeguardingConsent) {
    return NextResponse.json(
      { error: 'Schools must agree to EX Changeable School child-safeguarding guidelines.' },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();
  const app: SchoolApplication = {
    id: `sch-${Date.now()}`,
    schoolName,
    schoolType: String(body.schoolType || 'Secondary School'),
    city: String(body.city || 'Kathmandu'),
    countryCode: String(body.countryCode || 'NP'),
    website: body.website ? String(body.website) : undefined,
    officialEmailPrivate: officialEmail,
    principalName: String(body.principalName || 'Authorised Representative'),
    coordinatorName,
    estimatedStudents: Number(body.estimatedStudents || 100),
    proposedActivities: String(body.proposedActivities || 'Book & stationery exchange drive'),
    safeguardingConsent: true,
    status: 'submitted',
    createdAt: now,
    updatedAt: now,
  };

  schoolAppsStore.unshift(app);
  return NextResponse.json(
    {
      applicationId: app.id,
      status: app.status,
      notice: 'School application submitted for review. Official recognition requires approval.',
    },
    { status: 201 }
  );
}

export async function PATCH(req: NextRequest) {
  const admin = await getServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = (await req.json()) as {
    id: string;
    nextStatus: SchoolAppStatus;
    actorRole?: AdminRole;
  };
  const effectiveRoles: AdminRole[] = admin.roles?.length ? admin.roles : ['super_admin'];
  if (!hasPermission(effectiveRoles, 'schools:manage')) {
    return NextResponse.json(
      { error: 'Not authorized to review school applications.' },
      { status: 403 }
    );
  }
  const app = schoolAppsStore.find((s) => s.id === body.id);
  if (!app) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }
  app.status = body.nextStatus;
  app.updatedAt = new Date().toISOString();
  return NextResponse.json({ application: app });
}
