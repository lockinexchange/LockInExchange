-- 0014_homepage_cms_banners.sql
-- Babbal Exchange — Homepage CMS & Dynamic Announcements / Banners
-- RLS enabled: public can read active published settings/banners; writes require service role via Admin API.

CREATE TABLE IF NOT EXISTS public.cms_site_settings (
  id TEXT PRIMARY KEY DEFAULT 'homepage',
  hero_badge TEXT NOT NULL DEFAULT 'MAKE EVERY EXCHANGE BABBAL',
  hero_title TEXT NOT NULL DEFAULT 'Have This. Need That. EXCHANGE it.',
  hero_subtitle TEXT NOT NULL DEFAULT 'Discover a better way to exchange useful things, share what you no longer need, and connect with people who have what you are looking for.',
  primary_cta_label TEXT NOT NULL DEFAULT 'Offer What I Have',
  primary_cta_href TEXT NOT NULL DEFAULT '/list',
  secondary_cta_label TEXT NOT NULL DEFAULT 'Explore Exchanges',
  secondary_cta_href TEXT NOT NULL DEFAULT '/explore',
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.cms_site_settings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'cms_site_settings' AND policyname = 'cms_site_settings_public_read'
  ) THEN
    CREATE POLICY cms_site_settings_public_read ON public.cms_site_settings
      FOR SELECT TO public USING (true);
  END IF;
END $$;

INSERT INTO public.cms_site_settings (id) VALUES ('homepage') ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.cms_announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  cta_label TEXT,
  cta_href TEXT,
  placement TEXT NOT NULL DEFAULT 'homepage_top'
    CHECK (placement IN ('homepage_top', 'homepage_section', 'explore_top', 'schools_banner')),
  tone TEXT NOT NULL DEFAULT 'teal'
    CHECK (tone IN ('teal', 'coral', 'navy', 'amber')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  priority INTEGER NOT NULL DEFAULT 10,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.cms_announcements ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'cms_announcements' AND policyname = 'cms_announcements_public_published_read'
  ) THEN
    CREATE POLICY cms_announcements_public_published_read ON public.cms_announcements
      FOR SELECT TO public USING (status = 'published');
  END IF;
END $$;
