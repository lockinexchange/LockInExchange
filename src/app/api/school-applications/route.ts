import { NextRequest, NextResponse } from 'next/server';
import { hasPermission } from '@/lib/auth/rbac';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { sbRest } from '@/lib/supabase/server-rest';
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

interface DbSchoolAppRow {
  id: string;
  school_name: string;
  school_type: string;
  city: string;
  country_code: string;
  website: string | null;
  official_email_private: string;
  principal_name: string;
  coordinator_name: string;
  estimated_students: number;
  proposed_activities: string | null;
  safeguarding_consent: boolean;
  status: SchoolAppStatus;
  created_at: string;
  updated_at: string;
}

function mapRow(r: DbSchoolAppRow): SchoolApplication {
  return {
    id: r.id,
    schoolName: r.school_name,
    schoolType: r.school_type,
    city: r.city,
    countryCode: r.country_code,
    website: r.website || undefined,
    officialEmailPrivate: r.official_email_private,
    principalName: r.principal_name,
    coordinatorName: r.coordinator_name,
    estimatedStudents: r.estimated_students,
    proposedActivities: r.proposed_activities || '',
    safeguardingConsent: Boolean(r.safeguarding_consent),
    status: r.status,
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
    const dbRes = await sbRest('school_applications?select=*&order=created_at.desc');
    if (dbRes && dbRes.ok) {
      const rows = (await dbRes.json()) as DbSchoolAppRow[];
      return NextResponse.json({ applications: rows.map(mapRow) });
    }
    return NextResponse.json({ applications: schoolAppsStore });
  }

  const dbRes = await sbRest(
    'school_applications?select=*&status=in.(approved,active)&order=created_at.desc'
  );
  if (dbRes && dbRes.ok) {
    const rows = (await dbRes.json()) as DbSchoolAppRow[];
    const publicSchools = rows.map(mapRow).map(({ officialEmailPrivate: _priv, ...safe }) => safe);
    return NextResponse.json({ schools: publicSchools });
  }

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

  const dbRes = await sbRest('school_applications', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      school_name: schoolName,
      school_type: String(body.schoolType || 'Secondary School'),
      city: String(body.city || 'Kathmandu'),
      country_code: String(body.countryCode || 'NP'),
      website: body.website ? String(body.website).trim() : null,
      official_email_private: officialEmail,
      principal_name: String(body.principalName || 'Authorised Representative'),
      coordinator_name: coordinatorName,
      estimated_students: Math.max(1, Number(body.estimatedStudents || 100)),
      proposed_activities: String(body.proposedActivities || 'Book & stationery exchange drive'),
      safeguarding_consent: true,
      status: 'submitted',
    }),
  });

  if (dbRes) {
    if (!dbRes.ok) {
      const err = await dbRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: err?.message || 'Could not save school application.' },
        { status: 400 }
      );
    }
    const rows = (await dbRes.json()) as DbSchoolAppRow[];
    const created = rows[0];
    return NextResponse.json(
      {
        applicationId: created.id,
        status: created.status,
        notice: 'School application submitted for review. Official recognition requires approval.',
      },
      { status: 201 }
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

  const dbRes = await sbRest(`school_applications?id=eq.${encodeURIComponent(body.id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      status: body.nextStatus,
      updated_at: new Date().toISOString(),
    }),
  });
  if (dbRes) {
    if (!dbRes.ok) {
      return NextResponse.json({ error: 'Update failed' }, { status: 400 });
    }
    const rows = (await dbRes.json()) as DbSchoolAppRow[];
    if (!rows[0]) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }
    return NextResponse.json({ application: mapRow(rows[0]) });
  }

  const app = schoolAppsStore.find((s) => s.id === body.id);
  if (!app) {
    return NextResponse.json({ error: 'Application not found' }, { status: 404 });
  }
  app.status = body.nextStatus;
  app.updatedAt = new Date().toISOString();
  return NextResponse.json({ application: app });
}
