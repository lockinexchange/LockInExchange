-- 0012_nepal_school_intelligence_crm.sql
-- Babbal Exchange — Nepal National School Intelligence Database & EX Changeable Outreach CRM
-- Strictly internal Admin CRM (RLS enabled with NO public policies — service-role only).
-- Strictly separated from official EX Changeable participating schools (`school_applications`).

CREATE TABLE IF NOT EXISTS public.nepal_school_prospects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_code TEXT UNIQUE,
  official_name TEXT NOT NULL,
  alternate_name TEXT,
  nepali_name TEXT,
  operational_status TEXT NOT NULL DEFAULT 'active'
    CHECK (operational_status IN ('active', 'unverified', 'closed_or_inactive')),

  -- National Geographical Hierarchy (7 Provinces -> 77 Districts -> Municipality -> Ward)
  province TEXT NOT NULL CHECK (province IN (
    'Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'
  )),
  district TEXT NOT NULL,
  municipality TEXT NOT NULL,
  municipality_type TEXT NOT NULL DEFAULT 'municipality'
    CHECK (municipality_type IN ('metropolitan', 'sub_metropolitan', 'municipality', 'rural_municipality')),
  ward_number TEXT,
  locality TEXT,
  postal_address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  coord_precision TEXT NOT NULL DEFAULT 'unknown'
    CHECK (coord_precision IN ('exact_verified', 'approximate_geocoded', 'municipality_only', 'unknown')),
  google_maps_url TEXT,

  -- Classification
  ownership_type TEXT NOT NULL DEFAULT 'government_community'
    CHECK (ownership_type IN (
      'government_community', 'institutional_private', 'trust_foundation',
      'cooperative', 'religious_cultural', 'specialised', 'other'
    )),
  education_levels TEXT[] NOT NULL DEFAULT ARRAY['secondary'],
  grade_range TEXT,
  curriculum TEXT DEFAULT 'National (NEB/CDC)',
  religious_type TEXT,
  specialization TEXT,

  -- Official Public Contacts (never personal/scraped private numbers)
  official_phone TEXT,
  official_email TEXT,
  official_website TEXT,
  facebook_url TEXT,
  instagram_url TEXT,
  contact_person_name TEXT,
  contact_person_role TEXT,
  contact_person_email TEXT,

  -- Provenance & Field-Level Confidence
  source_name TEXT NOT NULL,
  source_url TEXT,
  source_type TEXT NOT NULL DEFAULT 'official_website',
  verification_status TEXT NOT NULL DEFAULT 'PARTIALLY_VERIFIED'
    CHECK (verification_status IN (
      'VERIFIED_OFFICIAL', 'VERIFIED_SECONDARY', 'PARTIALLY_VERIFIED',
      'UNVERIFIED', 'CONFLICTING_INFORMATION', 'OUTDATED',
      'CLOSED_OR_INACTIVE', 'REQUIRES_MANUAL_REVIEW'
    )),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  last_verified_at TIMESTAMPTZ,

  -- Outreach Pipeline (26-stage CRM)
  outreach_stage TEXT NOT NULL DEFAULT 'DISCOVERED' CHECK (outreach_stage IN (
    'DISCOVERED','RESEARCH_PENDING','DATA_VERIFICATION_PENDING','VERIFIED',
    'PRIORITY_IDENTIFIED','READY_FOR_OUTREACH','EMAIL_DRAFTED','EMAIL_APPROVED',
    'EMAIL_SENT','DELIVERED','OPENED','CLICKED','REPLIED','INTERESTED',
    'FOLLOW_UP_REQUIRED','MEETING_REQUESTED','MEETING_SCHEDULED','APPLICATION_STARTED',
    'APPLICATION_SUBMITTED','UNDER_REVIEW','APPROVED','OFFICIALLY_ONBOARDED',
    'NOT_INTERESTED','DO_NOT_CONTACT','INVALID_CONTACT','CLOSED'
  )),
  priority TEXT NOT NULL DEFAULT 'NEEDS_RESEARCH'
    CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW', 'NEEDS_RESEARCH')),
  priority_reason TEXT,
  assigned_to TEXT,
  do_not_contact BOOLEAN NOT NULL DEFAULT FALSE,
  opted_out BOOLEAN NOT NULL DEFAULT FALSE,
  internal_notes TEXT,
  next_followup_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.nepal_school_prospects ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_nepal_schools_geo
  ON public.nepal_school_prospects (province, district, outreach_stage);

-- One-School-at-a-Time Outreach Email Log
CREATE TABLE IF NOT EXISTS public.school_outreach_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.nepal_school_prospects(id) ON DELETE CASCADE,
  recipient_email TEXT NOT NULL,
  template_key TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'ne')),
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'draft' CHECK (delivery_status IN (
    'draft', 'approved', 'queued', 'sent_to_provider', 'accepted',
    'delivered', 'bounced', 'rejected', 'failed', 'unsubscribed', 'provider_not_configured'
  )),
  provider_message_id TEXT,
  provider_response TEXT,
  sent_by TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.school_outreach_emails ENABLE ROW LEVEL SECURITY;

-- Pipeline Stage Audit History
CREATE TABLE IF NOT EXISTS public.school_stage_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.nepal_school_prospects(id) ON DELETE CASCADE,
  from_stage TEXT,
  to_stage TEXT NOT NULL,
  actor TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.school_stage_history ENABLE ROW LEVEL SECURITY;

-- Seed initial verifiable landmark Nepalese schools across all 7 provinces
-- (Unverified email/phone/contact-person fields are intentionally left NULL — NEVER fabricated!)
INSERT INTO public.nepal_school_prospects (
  school_code, official_name, province, district, municipality, municipality_type,
  locality, latitude, longitude, coord_precision, ownership_type, education_levels,
  grade_range, curriculum, official_website, source_name, source_url, source_type,
  verification_status, outreach_stage, priority, priority_reason
) VALUES
  ('NP-BAG-KTM-001', 'Durbar High School (Bhanu Madhyamik Vidyalaya)', 'Bagmati', 'Kathmandu', 'Kathmandu Metropolitan City', 'metropolitan', 'Ranipokhari', 27.7077, 85.3156, 'exact_verified', 'government_community', ARRAY['basic','secondary'], '1-10', 'National (CDC)', NULL, 'Nepal Ministry of Education / Public Historic Registry', 'https://moest.gov.np', 'government_directory', 'VERIFIED_SECONDARY', 'DATA_VERIFICATION_PENDING', 'HIGH', 'Historic flagship public school in central Kathmandu — verify official email/phone before outreach'),
  ('NP-BAG-LAL-002', 'Patan High School (Patan Madhyamik Vidyalaya)', 'Bagmati', 'Lalitpur', 'Lalitpur Metropolitan City', 'metropolitan', 'Patan Dhoka', 27.6784, 85.3206, 'exact_verified', 'government_community', ARRAY['basic','secondary'], '1-12', 'National (NEB/CDC)', NULL, 'Lalitpur Metropolitan Education Directory', 'https://lmc.gov.np', 'municipal_directory', 'VERIFIED_SECONDARY', 'DATA_VERIFICATION_PENDING', 'HIGH', 'Major public school in Lalitpur near EX Changeable pilot zone'),
  ('NP-BAG-KTM-003', 'Budhanilkantha School', 'Bagmati', 'Kathmandu', 'Budhanilkantha Municipality', 'municipality', 'Narayanthan', 27.7755, 85.3607, 'exact_verified', 'trust_foundation', ARRAY['basic','secondary','higher_secondary'], '5-12', 'National + Cambridge A-Levels', 'https://bnks.edu.np', 'Budhanilkantha School Official Website', 'https://bnks.edu.np', 'official_website', 'VERIFIED_OFFICIAL', 'DATA_VERIFICATION_PENDING', 'HIGH', 'National residential school with strong student clubs and sustainability initiatives'),
  ('NP-BAG-LAL-004', 'St. Xavier''s School, Jawalakhel', 'Bagmati', 'Lalitpur', 'Lalitpur Metropolitan City', 'metropolitan', 'Jawalakhel', 27.6736, 85.3131, 'exact_verified', 'trust_foundation', ARRAY['primary','basic','secondary','higher_secondary'], '1-12', 'National (NEB/CDC)', 'https://sjs.edu.np', 'St. Xavier''s School Official Website', 'https://sjs.edu.np', 'official_website', 'VERIFIED_OFFICIAL', 'DATA_VERIFICATION_PENDING', 'HIGH', 'Active community service & student club culture in Lalitpur'),
  ('NP-BAG-BKT-005', 'Adarsha Azad Secondary School', 'Bagmati', 'Bhaktapur', 'Bhaktapur Municipality', 'municipality', 'Bhelukhel', 27.6697, 85.4281, 'approximate_geocoded', 'government_community', ARRAY['basic','secondary','higher_secondary'], '1-12', 'National (NEB/CDC)', NULL, 'Bhaktapur Municipal Education Records', 'https://bhaktapurmun.gov.np', 'municipal_directory', 'PARTIALLY_VERIFIED', 'RESEARCH_PENDING', 'MEDIUM', 'Community school in Bhaktapur — verify official contact details'),
  ('NP-KOS-MOR-001', 'Adarsha Secondary School, Biratnagar', 'Koshi', 'Morang', 'Biratnagar Metropolitan City', 'metropolitan', 'Main Road', 26.4550, 87.2785, 'approximate_geocoded', 'government_community', ARRAY['basic','secondary','higher_secondary'], '1-12', 'National (NEB/CDC)', NULL, 'Koshi Province / Biratnagar Education Directory', 'https://biratnagarmun.gov.np', 'municipal_directory', 'PARTIALLY_VERIFIED', 'RESEARCH_PENDING', 'MEDIUM', 'Flagship community school in Koshi Province'),
  ('NP-MAD-DHA-001', 'Saraswati Namuna Secondary School, Janakpur', 'Madhesh', 'Dhanusha', 'Janakpurdham Sub-Metropolitan City', 'sub_metropolitan', 'Janakpurdham', 26.7271, 85.9407, 'municipality_only', 'government_community', ARRAY['basic','secondary','higher_secondary'], '1-12', 'National (NEB/CDC)', NULL, 'CEHRD Model Schools Public List', 'https://cehrd.gov.np', 'government_directory', 'PARTIALLY_VERIFIED', 'RESEARCH_PENDING', 'MEDIUM', 'Model public school in Madhesh Province — verify contact email & exact coordinates'),
  ('NP-GAN-KAS-001', 'Gandaki Boarding School', 'Gandaki', 'Kaski', 'Pokhara Metropolitan City', 'metropolitan', 'Lamachaur', 28.2571, 83.9765, 'exact_verified', 'trust_foundation', ARRAY['basic','secondary','higher_secondary'], '4-12', 'National + Cambridge A-Levels', 'https://gbs.edu.np', 'Gandaki Boarding School Official Website', 'https://gbs.edu.np', 'official_website', 'VERIFIED_OFFICIAL', 'DATA_VERIFICATION_PENDING', 'HIGH', 'Regional residential school in Pokhara suitable for Gandaki pilot'),
  ('NP-LUM-RUP-001', 'Kalika Manavgyan Secondary School', 'Lumbini', 'Rupandehi', 'Butwal Sub-Metropolitan City', 'sub_metropolitan', 'Kalikanagar', 27.6866, 83.4653, 'exact_verified', 'government_community', ARRAY['basic','secondary','higher_secondary'], '1-12', 'National (NEB/CDC)', 'https://kalikaschoolbtl.edu.np', 'Kalika Manavgyan Official Website', 'https://kalikaschoolbtl.edu.np', 'official_website', 'VERIFIED_OFFICIAL', 'DATA_VERIFICATION_PENDING', 'HIGH', 'Nationally recognised public model school in Lumbini Province'),
  ('NP-KAR-SUR-001', 'Jananamuna Secondary School, Birendranagar', 'Karnali', 'Surkhet', 'Birendranagar Municipality', 'municipality', 'Birendranagar', 28.5983, 81.6184, 'municipality_only', 'government_community', ARRAY['basic','secondary','higher_secondary'], '1-12', 'National (NEB/CDC)', NULL, 'Karnali Provincial Education Directorate / CEHRD', 'https://cehrd.gov.np', 'government_directory', 'PARTIALLY_VERIFIED', 'RESEARCH_PENDING', 'MEDIUM', 'Provincial capital model school in Karnali — verify official email/phone'),
  ('NP-SUD-KAI-001', 'Panchodaya Secondary School, Dhangadhi', 'Sudurpashchim', 'Kailali', 'Dhangadhi Sub-Metropolitan City', 'sub_metropolitan', 'Hasanpur', 28.7011, 80.5898, 'approximate_geocoded', 'government_community', ARRAY['basic','secondary','higher_secondary'], '1-12', 'National (NEB/CDC)', NULL, 'CEHRD Model Schools / Dhangadhi Education Directory', 'https://dhangadhimun.gov.np', 'municipal_directory', 'PARTIALLY_VERIFIED', 'RESEARCH_PENDING', 'MEDIUM', 'Leading public school in Sudurpashchim Province — verify official contacts')
ON CONFLICT (school_code) DO NOTHING;
