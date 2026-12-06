import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import {
  ALL_NEPAL_PROVINCES,
  computeNepalCoverage,
  NEPAL_PROVINCES_AND_DISTRICTS,
  parseSchoolRosterCsv,
  SCHOOL_OUTREACH_STAGES,
  SchoolProspectRecord,
  schoolsToCsv,
} from '@/lib/schools/nepal-geography';
import {
  dispatchSchoolEmail,
  SCHOOL_EMAIL_TEMPLATES,
} from '@/lib/schools/email-templates';
import {
  ensureDriveFolder,
  getActiveGoogleDriveToken,
  getGoogleDriveOAuthConfig,
  uploadAssetToDrive,
} from '@/lib/ame/google-drive';

function getSb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase server env not configured.');
  return { url, key };
}

async function sbFetch(path: string, init?: RequestInit) {
  const { url, key } = getSb();
  return fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });
}

export async function GET(req: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const format = req.nextUrl.searchParams.get('format');
  const provinceFilter = req.nextUrl.searchParams.get('province');
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';

  const filters: string[] = [];
  if (provinceFilter && provinceFilter !== 'ALL') {
    filters.push(`province=eq.${encodeURIComponent(provinceFilter)}`);
  }
  if (q) {
    const safeQ = q.replace(/[(),*]/g, '');
    filters.push(
      `or=(official_name.ilike.*${encodeURIComponent(safeQ)}*,district.ilike.*${encodeURIComponent(safeQ)}*,municipality.ilike.*${encodeURIComponent(safeQ)}*,official_email.ilike.*${encodeURIComponent(safeQ)}*)`
    );
  }
  const filterQuery = filters.length ? `&${filters.join('&')}` : '';
  const limit = format === 'csv' ? 5000 : 250;

  const [schoolsRes, emailsRes, rpcRes] = await Promise.all([
    sbFetch(
      `nepal_school_prospects?select=*${filterQuery}&order=official_email.asc.nullslast,priority.asc,province.asc,district.asc&limit=${limit}`
    ),
    sbFetch('school_outreach_emails?select=*&order=created_at.desc&limit=50'),
    sbFetch('rpc/get_nepal_school_coverage', { method: 'POST', body: '{}' }),
  ]);

  const schools: SchoolProspectRecord[] = schoolsRes.ok ? await schoolsRes.json() : [];
  const emails = emailsRes.ok ? await emailsRes.json() : [];

  if (format === 'csv') {
    const csv = schoolsToCsv(schools);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="babbal-nepal-schools-${provinceFilter || 'national'}.csv"`,
      },
    });
  }

  let coverage = computeNepalCoverage(schools);
  if (rpcRes.ok) {
    const rpc = (await rpcRes.json()) as {
      totalSchools?: number;
      coveredProvinces?: number;
      coveredDistricts?: number;
      verifiedOfficialCount?: number;
      withOfficialEmailCount?: number;
      withOfficialPhoneCount?: number;
      withWebsiteCount?: number;
      withMappedCoordsCount?: number;
      contactedCount?: number;
      byProvince?: Record<
        string,
        {
          covered_districts: number;
          school_count: number;
          verified_count: number;
          with_email_count: number;
          with_coords_count: number;
        }
      >;
    };
    if (typeof rpc.totalSchools === 'number') {
      coverage = {
        totalProvinces: ALL_NEPAL_PROVINCES.length,
        coveredProvinces: rpc.coveredProvinces ?? coverage.coveredProvinces,
        totalDistricts: 77,
        coveredDistricts: rpc.coveredDistricts ?? coverage.coveredDistricts,
        totalSchools: rpc.totalSchools,
        verifiedOfficialCount: rpc.verifiedOfficialCount ?? 0,
        withOfficialEmailCount: rpc.withOfficialEmailCount ?? 0,
        withOfficialPhoneCount: rpc.withOfficialPhoneCount ?? 0,
        withWebsiteCount: rpc.withWebsiteCount ?? 0,
        withMappedCoordsCount: rpc.withMappedCoordsCount ?? 0,
        contactedCount: rpc.contactedCount ?? 0,
        byProvince: ALL_NEPAL_PROVINCES.map((prov) => {
          const p = rpc.byProvince?.[prov];
          return {
            province: prov,
            totalDistricts: NEPAL_PROVINCES_AND_DISTRICTS[prov].length,
            coveredDistricts: p?.covered_districts ?? 0,
            schoolCount: p?.school_count ?? 0,
            verifiedCount: p?.verified_count ?? 0,
            withEmailCount: p?.with_email_count ?? 0,
            withCoordsCount: p?.with_coords_count ?? 0,
          };
        }),
      };
    }
  }

  return NextResponse.json({
    schools,
    coverage,
    emails,
    templates: SCHOOL_EMAIL_TEMPLATES,
    provinces: ALL_NEPAL_PROVINCES,
    districtsByProvince: NEPAL_PROVINCES_AND_DISTRICTS,
    stages: SCHOOL_OUTREACH_STAGES,
    emailProviderConfigured: Boolean(
      (process.env.EMAIL_PROVIDER || '').toLowerCase() === 'resend' && process.env.EMAIL_API_KEY
    ),
  });
}

export async function POST(req: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const action = String(body.action || '');

  try {
    if (action === 'create_school') {
      const officialName = String(body.official_name || '').trim();
      const province = String(body.province || 'Bagmati');
      const district = String(body.district || 'Kathmandu');
      const municipality = String(body.municipality || '').trim();
      const sourceName = String(body.source_name || 'Manual Admin Verification').trim();

      if (!officialName || !municipality) {
        return NextResponse.json(
          { error: 'Official school name and municipality are required.' },
          { status: 400 }
        );
      }

      const code = `NP-${province.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-5)}`;
      const res = await sbFetch('nepal_school_prospects', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          school_code: code,
          official_name: officialName,
          province,
          district,
          municipality,
          locality: body.locality ? String(body.locality).trim() : null,
          ownership_type: String(body.ownership_type || 'government_community'),
          grade_range: body.grade_range ? String(body.grade_range).trim() : null,
          official_email: body.official_email ? String(body.official_email).trim() : null,
          official_phone: body.official_phone ? String(body.official_phone).trim() : null,
          official_website: body.official_website ? String(body.official_website).trim() : null,
          contact_person_name: body.contact_person_name ? String(body.contact_person_name).trim() : null,
          contact_person_role: body.contact_person_role ? String(body.contact_person_role).trim() : null,
          latitude: body.latitude ? Number(body.latitude) : null,
          longitude: body.longitude ? Number(body.longitude) : null,
          coord_precision: body.latitude && body.longitude ? 'approximate_geocoded' : 'unknown',
          source_name: sourceName,
          source_url: body.source_url ? String(body.source_url).trim() : null,
          verification_status: body.official_email ? 'VERIFIED_OFFICIAL' : 'PARTIALLY_VERIFIED',
          email_verified: Boolean(body.official_email),
          priority: String(body.priority || 'MEDIUM'),
          outreach_stage: body.official_email ? 'READY_FOR_OUTREACH' : 'RESEARCH_PENDING',
        }),
      });
      const created = await res.json();
      if (!res.ok) {
        return NextResponse.json({ error: created?.message || 'Insert failed' }, { status: 400 });
      }
      return NextResponse.json({ ok: true, school: created[0] }, { status: 201 });
    }

    if (action === 'update_school' && body.id) {
      const id = String(body.id);
      const allowedPatch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      for (const field of [
        'official_email', 'official_phone', 'official_website', 'contact_person_name',
        'contact_person_role', 'outreach_stage', 'priority', 'verification_status',
        'email_verified', 'do_not_contact', 'opted_out', 'internal_notes', 'next_followup_at',
      ]) {
        if (body[field] !== undefined) allowedPatch[field] = body[field];
      }
      if (body.verification_status === 'VERIFIED_OFFICIAL') {
        allowedPatch.last_verified_at = new Date().toISOString();
      }

      const res = await sbFetch(`nepal_school_prospects?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(allowedPatch),
      });
      const rows = await res.json();
      if (body.outreach_stage) {
        await sbFetch('school_stage_history', {
          method: 'POST',
          body: JSON.stringify({
            school_id: id,
            from_stage: body.from_stage ? String(body.from_stage) : null,
            to_stage: String(body.outreach_stage),
            actor: session.email,
            note: body.note ? String(body.note) : null,
          }),
        });
      }
      return NextResponse.json({ ok: true, school: rows[0] });
    }

    if (action === 'send_email') {
      const schoolId = String(body.school_id || '');
      const recipientEmail = String(body.recipient_email || '').trim();
      const subject = String(body.subject || '').trim();
      const emailBody = String(body.body || '').trim();
      const templateKey = String(body.template_key || 'intro_ex_changeable_en');
      const language = body.language === 'ne' ? 'ne' : 'en';

      if (!schoolId || !recipientEmail || !subject || !emailBody) {
        return NextResponse.json(
          { error: 'School, verified recipient email, subject, and body are required.' },
          { status: 400 }
        );
      }

      // Pre-send safety check: never email opted-out or do_not_contact schools
      const sRes = await sbFetch(`nepal_school_prospects?id=eq.${encodeURIComponent(schoolId)}&select=*`);
      const sRows = (await sRes.json()) as SchoolProspectRecord[];
      const school = sRows[0];
      if (!school) {
        return NextResponse.json({ error: 'School record not found.' }, { status: 404 });
      }
      if (school.do_not_contact || school.opted_out) {
        return NextResponse.json(
          { error: 'Blocked: This school is marked Do Not Contact / Opted Out.' },
          { status: 403 }
        );
      }

      const dispatch = await dispatchSchoolEmail({
        to: recipientEmail,
        subject,
        body: emailBody,
      });

      const logRes = await sbFetch('school_outreach_emails', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          school_id: schoolId,
          recipient_email: recipientEmail,
          template_key: templateKey,
          language,
          subject,
          body: emailBody,
          delivery_status: dispatch.status,
          provider_message_id: dispatch.providerMessageId || null,
          provider_response: dispatch.providerResponse,
          sent_by: session.email,
          sent_at: dispatch.status === 'accepted' ? new Date().toISOString() : null,
        }),
      });
      const logged = await logRes.json();

      const nextStage = dispatch.status === 'accepted' ? 'EMAIL_SENT' : 'EMAIL_APPROVED';
      await sbFetch(`nepal_school_prospects?id=eq.${encodeURIComponent(schoolId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          outreach_stage: nextStage,
          updated_at: new Date().toISOString(),
        }),
      });

      return NextResponse.json({
        ok: true,
        deliveryStatus: dispatch.status,
        message: dispatch.providerResponse,
        emailRecord: logged[0],
      });
    }

    if (action === 'bulk_import_csv') {
      const csvText = String(body.csv || '');
      if (!csvText.trim()) {
        return NextResponse.json({ error: 'CSV content is required.' }, { status: 400 });
      }
      const { validRows, errors } = parseSchoolRosterCsv(csvText);
      if (validRows.length === 0) {
        return NextResponse.json(
          { error: errors[0] || 'No valid school rows found in CSV.', errors },
          { status: 400 }
        );
      }

      const cappedRows = validRows.slice(0, 500);
      const existingRes = await sbFetch(
        'nepal_school_prospects?select=school_code,official_name,district&limit=2000'
      );
      const existing: Array<{ school_code: string | null; official_name: string; district: string }> =
        existingRes.ok ? await existingRes.json() : [];
      const existingCodes = new Set(existing.map((e) => (e.school_code || '').toUpperCase()).filter(Boolean));
      const existingNameDist = new Set(
        existing.map((e) => `${e.official_name.toLowerCase()}::${e.district.toLowerCase()}`)
      );

      const toInsert = [];
      let skippedDuplicates = 0;
      const nowStamp = Date.now().toString().slice(-5);

      for (let i = 0; i < cappedRows.length; i++) {
        const r = cappedRows[i];
        const key = `${r.official_name.toLowerCase()}::${r.district.toLowerCase()}`;
        const codeUpper = r.school_code ? r.school_code.toUpperCase() : '';
        if (existingNameDist.has(key) || (codeUpper && existingCodes.has(codeUpper))) {
          skippedDuplicates++;
          continue;
        }
        existingNameDist.add(key);
        const finalCode =
          r.school_code ||
          `NP-${r.province.slice(0, 3).toUpperCase()}-${r.district.slice(0, 3).toUpperCase()}-${nowStamp}-${i + 1}`;
        existingCodes.add(finalCode.toUpperCase());

        toInsert.push({
          school_code: finalCode,
          official_name: r.official_name,
          province: r.province,
          district: r.district,
          municipality: r.municipality,
          locality: r.locality,
          ownership_type: r.ownership_type,
          grade_range: r.grade_range,
          official_email: r.official_email,
          official_phone: r.official_phone,
          official_website: r.official_website,
          latitude: r.latitude,
          longitude: r.longitude,
          coord_precision: r.latitude !== null && r.longitude !== null ? 'approximate_geocoded' : 'unknown',
          source_name: r.source_name,
          source_url: r.source_url,
          verification_status: r.official_email ? 'VERIFIED_SECONDARY' : 'PARTIALLY_VERIFIED',
          email_verified: false,
          priority: r.priority,
          outreach_stage: 'RESEARCH_PENDING',
        });
      }

      if (toInsert.length > 0) {
        const insRes = await sbFetch('nepal_school_prospects', {
          method: 'POST',
          headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: JSON.stringify(toInsert),
        });
        if (!insRes.ok) {
          const errJson = await insRes.json().catch(() => ({}));
          return NextResponse.json(
            { error: errJson?.message || 'Bulk CSV insert failed.' },
            { status: 400 }
          );
        }
      }

      return NextResponse.json({
        ok: true,
        importedCount: toInsert.length,
        skippedDuplicates,
        validationErrors: errors.slice(0, 10),
      });
    }

    if (action === 'export_to_drive') {
      const token = await getActiveGoogleDriveToken();
      if (!token) {
        return NextResponse.json(
          { error: 'Connect Google Drive first inside Marketing Engine (AME) -> Google Drive Library.' },
          { status: 409 }
        );
      }
      const sRes = await sbFetch('nepal_school_prospects?select=*&order=province.asc,district.asc');
      const schools: SchoolProspectRecord[] = sRes.ok ? await sRes.json() : [];
      const csv = schoolsToCsv(schools);

      const rootId = getGoogleDriveOAuthConfig().rootFolderId;
      const schoolRoot = await ensureDriveFolder(
        token,
        rootId,
        'BABBAL_NATIONAL_SCHOOL_INTELLIGENCE'
      );
      const masterFolder = await ensureDriveFolder(
        token,
        schoolRoot.id,
        '01_MASTER_SCHOOL_DATABASE'
      );
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const uploaded = await uploadAssetToDrive({
        accessToken: token,
        folderId: masterFolder.id,
        filename: `BABBAL_NEPAL_SCHOOLS_MASTER_${dateStr}.csv`,
        mimeType: 'text/csv',
        content: csv,
      });

      return NextResponse.json({
        ok: true,
        filename: uploaded.filename,
        webViewLink: uploaded.webViewLink,
        rowCount: schools.length,
      });
    }

    return NextResponse.json({ error: 'Unknown School CRM action.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'School CRM operation failed.' },
      { status: 500 }
    );
  }
}
