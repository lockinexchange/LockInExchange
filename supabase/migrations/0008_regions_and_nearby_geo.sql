-- 0008_regions_and_nearby_geo.sql
-- Global Regional Experience & Privacy-First Nearby Exchange Discovery

-- 1. Listings: add coarsened public coordinates & regional availability scope
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS public_latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS public_longitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS availability_scope TEXT NOT NULL DEFAULT 'country'
    CHECK (availability_scope IN ('nearby', 'city', 'province', 'country', 'international')),
  ADD COLUMN IF NOT EXISTS location_visibility TEXT NOT NULL DEFAULT 'neighborhood'
    CHECK (location_visibility IN ('neighborhood', 'city_only', 'hidden'));

CREATE INDEX IF NOT EXISTS idx_listings_public_geo
  ON public.listings (country_code, status, public_latitude, public_longitude)
  WHERE status = 'active' AND public_latitude IS NOT NULL AND public_longitude IS NOT NULL;

-- 2. Profiles: independent regional browsing, home country, distance unit, and discoverability
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS home_country TEXT NOT NULL DEFAULT 'NP',
  ADD COLUMN IF NOT EXISTS preferred_browsing_country TEXT NOT NULL DEFAULT 'NP',
  ADD COLUMN IF NOT EXISTS distance_unit TEXT NOT NULL DEFAULT 'km'
    CHECK (distance_unit IN ('km', 'mi')),
  ADD COLUMN IF NOT EXISTS nearby_discoverable BOOLEAN NOT NULL DEFAULT TRUE;

-- 3. Regional Configurations table (admin-managed country enablement & localized metadata)
CREATE TABLE IF NOT EXISTS public.regional_configs (
  country_code TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  country_name TEXT NOT NULL,
  region_group TEXT NOT NULL,
  default_language TEXT NOT NULL DEFAULT 'en',
  default_distance_unit TEXT NOT NULL DEFAULT 'km' CHECK (default_distance_unit IN ('km', 'mi')),
  admin_level_1_label TEXT NOT NULL DEFAULT 'Province',
  admin_level_2_label TEXT NOT NULL DEFAULT 'City',
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.regional_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read enabled regional configs" ON public.regional_configs;
CREATE POLICY "Public can read enabled regional configs"
  ON public.regional_configs
  FOR SELECT
  USING (is_enabled = TRUE);

-- Seed baseline global regional configurations (idempotent)
INSERT INTO public.regional_configs (
  country_code, slug, country_name, region_group, default_language, default_distance_unit, admin_level_1_label, admin_level_2_label, is_enabled
) VALUES
  ('NP', 'nepal', 'Nepal', 'South Asia', 'en', 'km', 'Province', 'District', TRUE),
  ('IN', 'india', 'India', 'South Asia', 'en', 'km', 'State', 'City', TRUE),
  ('SG', 'singapore', 'Singapore', 'Southeast Asia', 'en', 'km', 'Region', 'Planning Area', TRUE),
  ('JP', 'japan', 'Japan', 'East Asia', 'en', 'km', 'Prefecture', 'City', TRUE),
  ('AE', 'uae', 'United Arab Emirates', 'Middle East', 'en', 'km', 'Emirate', 'Area', TRUE),
  ('GB', 'uk', 'United Kingdom', 'Europe', 'en', 'mi', 'Country / County', 'City', TRUE),
  ('US', 'usa', 'United States', 'North America', 'en', 'mi', 'State', 'City', TRUE),
  ('BR', 'brazil', 'Brazil', 'South America', 'en', 'km', 'State', 'City', TRUE),
  ('KE', 'kenya', 'Kenya', 'Africa', 'en', 'km', 'County', 'City', TRUE),
  ('AU', 'australia', 'Australia', 'Oceania', 'en', 'km', 'State', 'Suburb', TRUE)
ON CONFLICT (country_code) DO NOTHING;
