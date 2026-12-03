-- Migration 0007: Dual Intentions (EXCHANGE / GIVE_AWAY), Intention History,
-- Give Away Requests, Matching Suggestions, CSR Campaigns & Social Publish Jobs

ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS listing_intention TEXT NOT NULL DEFAULT 'EXCHANGE'
    CHECK (listing_intention IN ('EXCHANGE', 'GIVE_AWAY')),
  ADD COLUMN IF NOT EXISTS giveaway_allocation_method TEXT
    CHECK (giveaway_allocation_method IN (
      'first_come_first_served',
      'owner_selects_recipient',
      'prioritise_schools',
      'prioritise_verified_orgs',
      'community_only',
      'ex_changeable_event',
      'direct_collection'
    )),
  ADD COLUMN IF NOT EXISTS collection_instructions TEXT,
  ADD COLUMN IF NOT EXISTS custody_status TEXT NOT NULL DEFAULT 'NOT_APPLICABLE'
    CHECK (custody_status IN ('NOT_APPLICABLE', 'AWAITING_INTAKE', 'RECEIVED', 'STORED', 'ALLOCATED', 'EXCHANGED', 'RETURNED'));

CREATE INDEX IF NOT EXISTS listings_intention_status_idx
  ON public.listings (listing_intention, status, city);

CREATE TABLE IF NOT EXISTS public.listing_intention_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  from_intention TEXT NOT NULL,
  to_intention TEXT NOT NULL,
  actor_id UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.giveaway_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  giver_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'requested'
    CHECK (status IN ('requested', 'selected_reserved', 'declined', 'completed', 'cancelled')),
  giver_confirmed_at TIMESTAMPTZ,
  recipient_confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(listing_id, requester_id)
);

CREATE TABLE IF NOT EXISTS public.csr_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  objectives JSONB NOT NULL DEFAULT '[]'::jsonb,
  organising_partners JSONB NOT NULL DEFAULT '[]'::jsonb,
  target_beneficiaries TEXT,
  location TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  participation_instructions TEXT,
  verified_outcomes JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('upcoming', 'active', 'completed')),
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.social_publish_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  platform_caption TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'publishing', 'published', 'failed')),
  external_post_url TEXT,
  error_details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.listing_intention_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.giveaway_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.csr_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_publish_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "giveaway_requests_participants" ON public.giveaway_requests;
CREATE POLICY "giveaway_requests_participants" ON public.giveaway_requests
  FOR SELECT USING (
    giver_id = auth.uid()
    OR requester_id = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'giveaway_manager']::admin_role_enum[])
  );

DROP POLICY IF EXISTS "csr_campaigns_public_read" ON public.csr_campaigns;
CREATE POLICY "csr_campaigns_public_read" ON public.csr_campaigns
  FOR SELECT USING (TRUE);
