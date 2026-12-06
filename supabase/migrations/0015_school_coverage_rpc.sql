-- 0015_school_coverage_rpc.sql
-- Fast server-side national coverage aggregate across all 28,000+ Nepal school prospects.

CREATE OR REPLACE FUNCTION public.get_nepal_school_coverage()
RETURNS JSONB
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  WITH by_prov AS (
    SELECT
      province,
      COUNT(DISTINCT district)::int AS covered_districts,
      COUNT(*)::int AS school_count,
      COUNT(*) FILTER (WHERE verification_status = 'VERIFIED_OFFICIAL')::int AS verified_count,
      COUNT(*) FILTER (WHERE official_email IS NOT NULL AND official_email <> '')::int AS with_email_count,
      COUNT(*) FILTER (WHERE latitude IS NOT NULL AND longitude IS NOT NULL)::int AS with_coords_count
    FROM public.nepal_school_prospects
    GROUP BY province
  )
  SELECT jsonb_build_object(
    'totalSchools', (SELECT COUNT(*)::int FROM public.nepal_school_prospects),
    'coveredProvinces', (SELECT COUNT(DISTINCT province)::int FROM public.nepal_school_prospects),
    'coveredDistricts', (SELECT COUNT(DISTINCT (province || ':' || district))::int FROM public.nepal_school_prospects),
    'verifiedOfficialCount', (SELECT COUNT(*)::int FROM public.nepal_school_prospects WHERE verification_status = 'VERIFIED_OFFICIAL'),
    'withOfficialEmailCount', (SELECT COUNT(*)::int FROM public.nepal_school_prospects WHERE official_email IS NOT NULL AND official_email <> ''),
    'withOfficialPhoneCount', (SELECT COUNT(*)::int FROM public.nepal_school_prospects WHERE official_phone IS NOT NULL AND official_phone <> ''),
    'withWebsiteCount', (SELECT COUNT(*)::int FROM public.nepal_school_prospects WHERE official_website IS NOT NULL AND official_website <> ''),
    'withMappedCoordsCount', (SELECT COUNT(*)::int FROM public.nepal_school_prospects WHERE latitude IS NOT NULL AND longitude IS NOT NULL),
    'contactedCount', (SELECT COUNT(*)::int FROM public.nepal_school_prospects WHERE outreach_stage IN ('EMAIL_SENT','DELIVERED','REPLIED','INTERESTED','MEETING_SCHEDULED','APPLICATION_SUBMITTED','OFFICIALLY_ONBOARDED')),
    'byProvince', COALESCE((SELECT jsonb_object_agg(province, to_jsonb(by_prov)) FROM by_prov), '{}'::jsonb)
  );
$$;
