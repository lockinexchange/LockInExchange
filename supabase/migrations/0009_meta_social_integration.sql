-- 0009_meta_social_integration.sql
-- Official Meta (Facebook Page + Instagram Business) OAuth Connections & Webhook Events

-- 1. Encrypted OAuth connections table (strictly server-side / service-role only)
CREATE TABLE IF NOT EXISTS public.social_connections (
  platform TEXT PRIMARY KEY CHECK (platform IN ('facebook', 'instagram', 'tiktok', 'youtube', 'linkedin')),
  display_name TEXT NOT NULL,
  account_handle TEXT NOT NULL DEFAULT '',
  external_account_id TEXT NOT NULL DEFAULT '',
  external_page_id TEXT,
  access_token_encrypted TEXT,
  token_expires_at TIMESTAMPTZ,
  scopes TEXT[] NOT NULL DEFAULT '{}',
  connection_status TEXT NOT NULL DEFAULT 'not_connected'
    CHECK (connection_status IN ('connected', 'not_connected', 'expired', 'revoked')),
  connected_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS with NO public policies — tokens are strictly service-role only!
ALTER TABLE public.social_connections ENABLE ROW LEVEL SECURITY;

-- 2. Verified Meta Webhook Events log (for devtools_webhook_test & live Page/IG events)
CREATE TABLE IF NOT EXISTS public.meta_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  object_type TEXT NOT NULL DEFAULT 'unknown',
  event_summary TEXT NOT NULL DEFAULT '',
  signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.meta_webhook_events ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_meta_webhook_events_received
  ON public.meta_webhook_events (received_at DESC);
