export type NepalProvince =
  | 'Koshi'
  | 'Madhesh'
  | 'Bagmati'
  | 'Gandaki'
  | 'Lumbini'
  | 'Karnali'
  | 'Sudurpashchim';

/**
 * Complete authoritative registry of all 7 Provinces and all 77 Districts of Nepal.
 */
export const NEPAL_PROVINCES_AND_DISTRICTS: Record<NepalProvince, string[]> = {
  Koshi: [
    'Bhojpur', 'Dhankuta', 'Ilam', 'Jhapa', 'Khotang', 'Morang', 'Okhaldhunga',
    'Panchthar', 'Sankhuwasabha', 'Solukhumbu', 'Sunsari', 'Taplejung', 'Terhathum', 'Udayapur',
  ],
  Madhesh: [
    'Bara', 'Dhanusha', 'Mahottari', 'Parsa', 'Rautahat', 'Saptari', 'Sarlahi', 'Siraha',
  ],
  Bagmati: [
    'Bhaktapur', 'Chitwan', 'Dhading', 'Dolakha', 'Kathmandu', 'Kavrepalanchok', 'Lalitpur',
    'Makwanpur', 'Nuwakot', 'Ramechhap', 'Rasuwa', 'Sindhuli', 'Sindhupalchok',
  ],
  Gandaki: [
    'Baglung', 'Gorkha', 'Kaski', 'Lamjung', 'Manang', 'Mustang', 'Myagdi',
    'Nawalpur', 'Parbat', 'Syangja', 'Tanahun',
  ],
  Lumbini: [
    'Arghakhanchi', 'Banke', 'Bardiya', 'Dang', 'Eastern Rukum', 'Gulmi',
    'Kapilvastu', 'Palpa', 'Parasi', 'Pyuthan', 'Rolpa', 'Rupandehi',
  ],
  Karnali: [
    'Dailekh', 'Dolpa', 'Humla', 'Jajarkot', 'Jumla', 'Kalikot',
    'Mugu', 'Salyan', 'Surkhet', 'Western Rukum',
  ],
  Sudurpashchim: [
    'Achham', 'Baitadi', 'Bajhang', 'Bajura', 'Dadeldhura',
    'Darchula', 'Doti', 'Kailali', 'Kanchanpur',
  ],
};

export const ALL_NEPAL_PROVINCES = Object.keys(NEPAL_PROVINCES_AND_DISTRICTS) as NepalProvince[];
export const TOTAL_NEPAL_DISTRICTS = Object.values(NEPAL_PROVINCES_AND_DISTRICTS).reduce(
  (sum, d) => sum + d.length,
  0
); // 77

export const SCHOOL_OUTREACH_STAGES = [
  'DISCOVERED',
  'RESEARCH_PENDING',
  'DATA_VERIFICATION_PENDING',
  'VERIFIED',
  'PRIORITY_IDENTIFIED',
  'READY_FOR_OUTREACH',
  'EMAIL_DRAFTED',
  'EMAIL_APPROVED',
  'EMAIL_SENT',
  'DELIVERED',
  'OPENED',
  'CLICKED',
  'REPLIED',
  'INTERESTED',
  'FOLLOW_UP_REQUIRED',
  'MEETING_REQUESTED',
  'MEETING_SCHEDULED',
  'APPLICATION_STARTED',
  'APPLICATION_SUBMITTED',
  'UNDER_REVIEW',
  'APPROVED',
  'OFFICIALLY_ONBOARDED',
  'NOT_INTERESTED',
  'DO_NOT_CONTACT',
  'INVALID_CONTACT',
  'CLOSED',
] as const;

export interface SchoolProspectRecord {
  id: string;
  school_code: string | null;
  official_name: string;
  alternate_name: string | null;
  nepali_name: string | null;
  operational_status: string;
  province: NepalProvince;
  district: string;
  municipality: string;
  municipality_type: string;
  ward_number: string | null;
  locality: string | null;
  latitude: number | null;
  longitude: number | null;
  coord_precision: 'exact_verified' | 'approximate_geocoded' | 'municipality_only' | 'unknown';
  ownership_type: string;
  education_levels: string[];
  grade_range: string | null;
  curriculum: string | null;
  official_phone: string | null;
  official_email: string | null;
  official_website: string | null;
  contact_person_name: string | null;
  contact_person_role: string | null;
  source_name: string;
  source_url: string | null;
  verification_status: string;
  email_verified: boolean;
  outreach_stage: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | 'NEEDS_RESEARCH';
  priority_reason: string | null;
  do_not_contact: boolean;
  opted_out: boolean;
  internal_notes: string | null;
  next_followup_at: string | null;
  updated_at: string;
}

export function computeNepalCoverage(schools: SchoolProspectRecord[]) {
  const provincesWithData = new Set(schools.map((s) => s.province));
  const districtsWithData = new Set(schools.map((s) => `${s.province}:${s.district}`));

  const byProvince = ALL_NEPAL_PROVINCES.map((prov) => {
    const provSchools = schools.filter((s) => s.province === prov);
    const totalDistricts = NEPAL_PROVINCES_AND_DISTRICTS[prov].length;
    const coveredDistricts = new Set(provSchools.map((s) => s.district)).size;
    return {
      province: prov,
      totalDistricts,
      coveredDistricts,
      schoolCount: provSchools.length,
      verifiedCount: provSchools.filter((s) => s.verification_status === 'VERIFIED_OFFICIAL').length,
      withEmailCount: provSchools.filter((s) => Boolean(s.official_email)).length,
      withCoordsCount: provSchools.filter((s) => s.latitude !== null && s.longitude !== null).length,
    };
  });

  return {
    totalProvinces: ALL_NEPAL_PROVINCES.length,
    coveredProvinces: provincesWithData.size,
    totalDistricts: TOTAL_NEPAL_DISTRICTS,
    coveredDistricts: districtsWithData.size,
    totalSchools: schools.length,
    verifiedOfficialCount: schools.filter((s) => s.verification_status === 'VERIFIED_OFFICIAL').length,
    withOfficialEmailCount: schools.filter((s) => Boolean(s.official_email)).length,
    withOfficialPhoneCount: schools.filter((s) => Boolean(s.official_phone)).length,
    withWebsiteCount: schools.filter((s) => Boolean(s.official_website)).length,
    withMappedCoordsCount: schools.filter((s) => s.latitude !== null && s.longitude !== null).length,
    contactedCount: schools.filter((s) =>
      ['EMAIL_SENT', 'DELIVERED', 'REPLIED', 'INTERESTED', 'MEETING_SCHEDULED', 'APPLICATION_SUBMITTED', 'OFFICIALLY_ONBOARDED'].includes(s.outreach_stage)
    ).length,
    byProvince,
  };
}

export function schoolsToCsv(schools: SchoolProspectRecord[]): string {
  const headers = [
    'school_code', 'official_name', 'province', 'district', 'municipality', 'locality',
    'ownership_type', 'grade_range', 'curriculum', 'official_email', 'official_phone',
    'official_website', 'contact_person_name', 'contact_person_role',
    'latitude', 'longitude', 'coord_precision', 'verification_status',
    'outreach_stage', 'priority', 'source_name', 'source_url',
  ];
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = schools.map((s) =>
    [
      s.school_code, s.official_name, s.province, s.district, s.municipality, s.locality,
      s.ownership_type, s.grade_range, s.curriculum, s.official_email, s.official_phone,
      s.official_website, s.contact_person_name, s.contact_person_role,
      s.latitude, s.longitude, s.coord_precision, s.verification_status,
      s.outreach_stage, s.priority, s.source_name, s.source_url,
    ]
      .map(esc)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export interface ParsedSchoolImportRow {
  school_code?: string;
  official_name: string;
  province: NepalProvince;
  district: string;
  municipality: string;
  locality: string | null;
  ownership_type:
    | 'government_community'
    | 'institutional_private'
    | 'trust_foundation'
    | 'cooperative'
    | 'religious_cultural'
    | 'specialised'
    | 'other';
  grade_range: string | null;
  official_email: string | null;
  official_phone: string | null;
  official_website: string | null;
  latitude: number | null;
  longitude: number | null;
  source_name: string;
  source_url: string | null;
  priority: 'HIGH' | 'MEDIUM' | 'LOW' | 'NEEDS_RESEARCH';
}

const VALID_OWNERSHIP_TYPES = new Set([
  'government_community',
  'institutional_private',
  'trust_foundation',
  'cooperative',
  'religious_cultural',
  'specialised',
  'other',
]);

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * Parses an official CEHRD / municipal CSV roster with strict province/district validation
 * and zero-fabrication defaults (blank contact fields remain null).
 */
export function parseSchoolRosterCsv(csvText: string): {
  validRows: ParsedSchoolImportRow[];
  errors: string[];
} {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { validRows: [], errors: ['CSV must include a header row and at least one school row.'] };
  }

  const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const col = (name: string) => headers.indexOf(name);

  const nameIdx = col('official_name');
  const provIdx = col('province');
  const distIdx = col('district');
  const muniIdx = col('municipality');

  if (nameIdx === -1 || provIdx === -1 || distIdx === -1 || muniIdx === -1) {
    return {
      validRows: [],
      errors: [
        'Missing required CSV columns. Required headers: official_name, province, district, municipality.',
      ],
    };
  }

  const validRows: ParsedSchoolImportRow[] = [];
  const errors: string[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cells = splitCsvLine(lines[r]);
    const get = (key: string) => {
      const idx = col(key);
      return idx >= 0 && idx < cells.length ? cells[idx].trim() : '';
    };

    const officialName = get('official_name');
    const rawProvince = get('province');
    const rawDistrict = get('district');
    const municipality = get('municipality');

    const matchedProvince = ALL_NEPAL_PROVINCES.find(
      (p) => p.toLowerCase() === rawProvince.toLowerCase()
    );
    if (!officialName || !municipality || !matchedProvince) {
      errors.push(`Row ${r + 1}: Invalid or missing official_name, province ("${rawProvince}"), or municipality.`);
      continue;
    }

    const matchedDistrict = NEPAL_PROVINCES_AND_DISTRICTS[matchedProvince].find(
      (d) => d.toLowerCase() === rawDistrict.toLowerCase()
    );
    if (!matchedDistrict) {
      errors.push(`Row ${r + 1}: District "${rawDistrict}" does not belong to ${matchedProvince} Province.`);
      continue;
    }

    const rawOwnership = get('ownership_type').toLowerCase();
    const ownershipType = VALID_OWNERSHIP_TYPES.has(rawOwnership)
      ? (rawOwnership as ParsedSchoolImportRow['ownership_type'])
      : 'government_community';

    const rawPriority = get('priority').toUpperCase();
    const priority = (['HIGH', 'MEDIUM', 'LOW', 'NEEDS_RESEARCH'].includes(rawPriority)
      ? rawPriority
      : 'MEDIUM') as ParsedSchoolImportRow['priority'];

    const latNum = get('latitude') ? Number(get('latitude')) : NaN;
    const lngNum = get('longitude') ? Number(get('longitude')) : NaN;

    validRows.push({
      school_code: get('school_code') || undefined,
      official_name: officialName,
      province: matchedProvince,
      district: matchedDistrict,
      municipality,
      locality: get('locality') || null,
      ownership_type: ownershipType,
      grade_range: get('grade_range') || null,
      official_email: get('official_email') || null,
      official_phone: get('official_phone') || null,
      official_website: get('official_website') || null,
      latitude: Number.isFinite(latNum) ? latNum : null,
      longitude: Number.isFinite(lngNum) ? lngNum : null,
      source_name: get('source_name') || 'CEHRD / Municipal CSV Import',
      source_url: get('source_url') || null,
      priority,
    });
  }

  return { validRows, errors };
}
