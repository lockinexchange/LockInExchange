-- 0011_ame_creative_drive_learning.sql
-- Babbal AME Next-Gen: Campaigns, Google Drive Asset Registry, Post Performance Intelligence & Learning Memory
-- Strictly additive & non-destructive; RLS enabled with server-only service-role access.

-- 1. Campaign Intelligence
CREATE TABLE IF NOT EXISTS public.ame_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  objective TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'brand_awareness',
  audience_segment TEXT NOT NULL DEFAULT 'individuals_and_communities',
  geographic_focus TEXT NOT NULL DEFAULT 'NP,GLOBAL',
  key_message TEXT NOT NULL,
  landing_path TEXT NOT NULL DEFAULT '/explore',
  cta TEXT NOT NULL DEFAULT 'Have This. Need That. EXCHANGE it.',
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('draft', 'active', 'paused', 'completed', 'archived')),
  budget_cap_usd NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  kpis JSONB NOT NULL DEFAULT '{"primary":"website_visits","secondary":["registrations","listings_created"]}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_campaigns ENABLE ROW LEVEL SECURITY;

INSERT INTO public.ame_campaigns (slug, name, objective, category, audience_segment, key_message, landing_path, cta)
VALUES
  ('have-this-need-that', 'Have This. Need That. EXCHANGE it.', 'Drive founding community awareness & first-wave cashless listings', 'brand_awareness', 'individuals_and_families', 'Exchange useful items and skills with zero asking prices and zero cash top-ups.', '/list', 'Offer What I Have'),
  ('good-things-another-life', 'Good Things Deserve Another Life (Give Away)', 'Grow Give Away generosity for neighbours, students, and schools', 'give_away_awareness', 'students_and_communities', 'Offer useful things freely without expecting anything in return.', '/nepal/give-away', 'Give Something Away'),
  ('business-surplus-exchange', 'Business Exchange & Circular Assets', 'Connect local businesses to exchange surplus equipment and services', 'business_exchange', 'small_businesses', 'Turn idle equipment and surplus capacity into productive business exchanges.', '/business-exchange', 'Explore Business Exchange')
ON CONFLICT (slug) DO NOTHING;

-- 2. Google Drive Creative Asset Registry (Primary Long-Term Media Store)
CREATE TABLE IF NOT EXISTS public.ame_drive_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drive_file_id TEXT NOT NULL UNIQUE,
  drive_folder_id TEXT NOT NULL,
  web_view_link TEXT,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  aspect_ratio TEXT,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('static_image', 'animated_motion', 'video', 'audio', 'brief_doc', 'report')),
  platform TEXT,
  campaign_id UUID REFERENCES public.ame_campaigns(id) ON DELETE SET NULL,
  calendar_item_id UUID REFERENCES public.ame_content_calendar(id) ON DELETE SET NULL,
  provider TEXT NOT NULL DEFAULT 'babbal_svg_studio',
  model TEXT NOT NULL DEFAULT 'deterministic-v2',
  version INTEGER NOT NULL DEFAULT 1,
  approval_status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (approval_status IN ('pending_review', 'approved', 'needs_revision', 'rejected', 'archived')),
  qa_dimensions JSONB NOT NULL DEFAULT '{}'::jsonb,
  checksum_sha256 TEXT,
  estimated_cost_usd NUMERIC(10,4) NOT NULL DEFAULT 0.0000,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_drive_assets ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_ame_drive_assets_campaign
  ON public.ame_drive_assets (campaign_id, created_at DESC);

-- 3. Post-Level Performance Snapshots (24h, 72h, 7d, 28d review windows)
CREATE TABLE IF NOT EXISTS public.ame_post_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  calendar_item_id UUID REFERENCES public.ame_content_calendar(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  external_post_id TEXT,
  review_window TEXT NOT NULL CHECK (review_window IN ('24h', '72h', '7d', '28d', 'manual')),
  impressions INTEGER,
  reach INTEGER,
  views INTEGER,
  likes INTEGER,
  comments INTEGER,
  shares INTEGER,
  saves INTEGER,
  link_clicks INTEGER,
  website_sessions INTEGER,
  attributed_conversions INTEGER,
  metric_source TEXT NOT NULL DEFAULT 'official_api',
  notes TEXT,
  captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_post_performance ENABLE ROW LEVEL SECURITY;

-- 4. Controlled Marketing Experiments & Learning Knowledge Base
CREATE TABLE IF NOT EXISTS public.ame_experiments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID REFERENCES public.ame_campaigns(id) ON DELETE SET NULL,
  hypothesis TEXT NOT NULL,
  variant_a TEXT NOT NULL,
  variant_b TEXT NOT NULL,
  primary_kpi TEXT NOT NULL DEFAULT 'website_sessions',
  min_sample_size INTEGER NOT NULL DEFAULT 50,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'running', 'completed', 'inconclusive')),
  decision TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_experiments ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.ame_learning_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL DEFAULT 'creative_pattern',
  platform TEXT NOT NULL DEFAULT 'all',
  finding TEXT NOT NULL,
  evidence_summary TEXT NOT NULL,
  confidence TEXT NOT NULL DEFAULT 'preliminary' CHECK (confidence IN ('preliminary', 'moderate', 'high')),
  applied_to_strategy BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_learning_insights ENABLE ROW LEVEL SECURITY;

-- 5. Allow 'google_drive' inside social_connections for encrypted OAuth token storage
ALTER TABLE public.social_connections
  DROP CONSTRAINT IF EXISTS social_connections_platform_check;
ALTER TABLE public.social_connections
  ADD CONSTRAINT social_connections_platform_check
  CHECK (platform IN ('facebook', 'instagram', 'tiktok', 'youtube', 'linkedin', 'google_drive'));
