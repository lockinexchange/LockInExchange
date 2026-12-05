-- 0010_autonomous_marketing_engine.sql
-- Babbal Autonomous Marketing Engine (AME) — Phase 1 Foundation Schema
-- Strictly additive & non-destructive; RLS enabled with service-role-only server access.

-- 1. Global AME Settings & Autonomous Controls
CREATE TABLE IF NOT EXISTS public.ame_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  is_initialized BOOLEAN NOT NULL DEFAULT FALSE,
  autonomous_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  emergency_paused BOOLEAN NOT NULL DEFAULT FALSE,
  ai_mode TEXT NOT NULL DEFAULT 'LOCAL_FIRST'
    CHECK (ai_mode IN ('LOCAL_FIRST', 'HYBRID', 'EXTERNAL_FALLBACK')),
  preferred_provider TEXT NOT NULL DEFAULT 'direct_official'
    CHECK (preferred_provider IN ('direct_official', 'postiz')),
  monthly_ai_budget_usd NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  current_month_ai_spend_usd NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  min_queue_depth INTEGER NOT NULL DEFAULT 10,
  max_regeneration_attempts INTEGER NOT NULL DEFAULT 3,
  target_regions TEXT[] NOT NULL DEFAULT ARRAY['NP', 'GLOBAL'],
  content_languages TEXT[] NOT NULL DEFAULT ARRAY['en'],
  weekly_frequency JSONB NOT NULL DEFAULT '{"instagram":3,"facebook":3,"tiktok":3,"youtube":3,"linkedin":3}'::jsonb,
  pillar_allocation JSONB NOT NULL DEFAULT '{"education_circular":25,"exchange_giveaway_stories":25,"product_feature_education":20,"community_ex_changeable":15,"business_csr_partnerships":10,"brand_awareness_campaigns":5}'::jsonb,
  posting_windows JSONB NOT NULL DEFAULT '{"timezone":"Asia/Kathmandu","slots":["09:30","13:00","18:30"]}'::jsonb,
  safety_rules JSONB NOT NULL DEFAULT '{"auto_qa":true,"require_consent":true,"duplicate_guard":true,"zero_cash_guard":true,"pii_guard":true}'::jsonb,
  last_website_sync_at TIMESTAMPTZ,
  last_strategy_run_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO public.ame_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING;

-- 2. Brand Intelligence & Website Knowledge Repository
CREATE TABLE IF NOT EXISTS public.ame_brand_knowledge (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL CHECK (source_type IN ('brand_core', 'website_page', 'feature_doc', 'faq', 'campaign', 'research_source')),
  source_key TEXT NOT NULL UNIQUE,
  source_url TEXT,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  is_excluded BOOLEAN NOT NULL DEFAULT FALSE,
  last_synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_brand_knowledge ENABLE ROW LEVEL SECURITY;

-- 3. Shared SEO / AEO / GEO Topic & Opportunity Intelligence
CREATE TABLE IF NOT EXISTS public.ame_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_key TEXT NOT NULL UNIQUE,
  topic_type TEXT NOT NULL CHECK (topic_type IN ('seo_cluster', 'aeo_question', 'geo_entity', 'website_change')),
  pillar TEXT NOT NULL,
  primary_keyword TEXT NOT NULL,
  question TEXT,
  destination_path TEXT NOT NULL DEFAULT '/explore',
  target_region TEXT NOT NULL DEFAULT 'GLOBAL',
  source_url TEXT,
  priority_score INTEGER NOT NULL DEFAULT 70,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'used', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_topics ENABLE ROW LEVEL SECURITY;

-- 4. Database-Driven Platform Capability Matrix
CREATE TABLE IF NOT EXISTS public.ame_platform_capabilities (
  platform TEXT PRIMARY KEY CHECK (platform IN ('instagram', 'facebook', 'tiktok', 'youtube', 'linkedin')),
  provider TEXT NOT NULL DEFAULT 'direct_official',
  supports_text BOOLEAN NOT NULL DEFAULT FALSE,
  supports_single_image BOOLEAN NOT NULL DEFAULT FALSE,
  supports_carousel BOOLEAN NOT NULL DEFAULT FALSE,
  supports_video BOOLEAN NOT NULL DEFAULT FALSE,
  supports_reel_short BOOLEAN NOT NULL DEFAULT FALSE,
  supports_scheduled BOOLEAN NOT NULL DEFAULT TRUE,
  supports_analytics BOOLEAN NOT NULL DEFAULT FALSE,
  capability_notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_platform_capabilities ENABLE ROW LEVEL SECURITY;

INSERT INTO public.ame_platform_capabilities (
  platform, provider, supports_text, supports_single_image, supports_carousel, supports_video, supports_reel_short, supports_scheduled, supports_analytics, capability_notes
) VALUES
  ('instagram', 'direct_official', FALSE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, 'Meta Graph API v21.0 — requires public image/video URL; no text-only posts.'),
  ('facebook', 'direct_official', TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, 'Meta Graph API v21.0 — supports Page feed text, photos, links, and videos.'),
  ('linkedin', 'direct_official', TRUE, TRUE, FALSE, FALSE, FALSE, TRUE, FALSE, 'LinkedIn ugcPosts API — member posting active; org posting requires Community Management API review.'),
  ('youtube', 'direct_official', FALSE, FALSE, FALSE, TRUE, TRUE, TRUE, TRUE, 'YouTube Data API v3 — Shorts & video resumable upload (10k quota units/day).'),
  ('tiktok', 'direct_official', FALSE, FALSE, FALSE, TRUE, TRUE, FALSE, FALSE, 'TikTok Content Posting API — public Direct Post activates after TikTok App Review approval.')
ON CONFLICT (platform) DO NOTHING;

-- 5. Autonomous Rolling 30-Day Content Calendar (Full 17-State Lifecycle)
CREATE TABLE IF NOT EXISTS public.ame_content_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL CHECK (platform IN ('instagram', 'facebook', 'tiktok', 'youtube', 'linkedin')),
  pillar TEXT NOT NULL,
  format TEXT NOT NULL,
  aspect_ratio TEXT NOT NULL DEFAULT '1:1',
  template_id TEXT NOT NULL DEFAULT 'editorial_card',
  title TEXT NOT NULL,
  caption TEXT NOT NULL,
  hashtags TEXT[] NOT NULL DEFAULT '{}',
  cta TEXT NOT NULL DEFAULT 'Explore Babbal Exchange',
  destination_url TEXT NOT NULL DEFAULT 'https://www.babbalexchange.com/explore',
  utm_campaign TEXT NOT NULL DEFAULT 'ame_autonomous',
  utm_content TEXT NOT NULL DEFAULT '',
  media_url TEXT,
  status TEXT NOT NULL DEFAULT 'PLANNED' CHECK (status IN (
    'IDEA','PLANNED','GENERATING','GENERATED','VALIDATING','VALIDATION_FAILED',
    'READY','SCHEDULED','PUBLISHING','PUBLISHED','PARTIALLY_PUBLISHED','FAILED',
    'RETRY_PENDING','ACCOUNT_REAUTH_REQUIRED','PLATFORM_RESTRICTED','CANCELLED','ARCHIVED'
  )),
  qa_score INTEGER NOT NULL DEFAULT 0,
  qa_report JSONB NOT NULL DEFAULT '{}'::jsonb,
  retry_count INTEGER NOT NULL DEFAULT 0,
  scheduled_for TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  external_post_id TEXT,
  provider_used TEXT NOT NULL DEFAULT 'direct_official',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_content_calendar ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_ame_calendar_status_sched
  ON public.ame_content_calendar (status, scheduled_for ASC);

-- 6. Modular AI Agent Execution Logs & System Health Alerts
CREATE TABLE IF NOT EXISTS public.ame_agent_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_name TEXT NOT NULL,
  action TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ok', 'warning', 'error')),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_agent_logs ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_ame_agent_logs_created
  ON public.ame_agent_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS public.ame_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  severity TEXT NOT NULL CHECK (severity IN ('info', 'warning', 'critical')),
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ame_alerts ENABLE ROW LEVEL SECURITY;
