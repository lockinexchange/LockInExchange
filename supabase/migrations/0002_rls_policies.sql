-- ============================================================================
-- LOCK IN EXCHANGE — ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.property_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposal_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_share_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ex_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: Check if current user has an admin role
CREATE OR REPLACE FUNCTION public.has_admin_role(required_roles admin_role_enum[])
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = ANY(required_roles)
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- PROFILES: Public read of non-PII is handled via views/DTOs; direct row read restricted to self & admins
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'customer_support']::admin_role_enum[])
  );

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- GUEST TOKENS: Completely locked down to service_role only (never readable by anon/auth clients)
CREATE POLICY "guest_tokens_no_client_access" ON public.guest_tokens
  FOR ALL USING (FALSE);

-- CATEGORIES & COMMUNITIES: Public read for active/approved
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = TRUE);

CREATE POLICY "communities_public_read" ON public.communities
  FOR SELECT USING (approval_status = 'approved');

-- LISTINGS: Active listings are public; drafts/paused visible only to owner or moderators
CREATE POLICY "listings_select_active_or_owner" ON public.listings
  FOR SELECT USING (
    status = 'active'
    OR owner_id = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'listing_moderator']::admin_role_enum[])
  );

CREATE POLICY "listings_insert_auth" ON public.listings
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "listings_update_owner_or_mod" ON public.listings
  FOR UPDATE USING (
    owner_id = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'listing_moderator']::admin_role_enum[])
  );

-- PROPERTY DOCUMENTS: Strictly restricted to uploader and authorized admins
CREATE POLICY "property_docs_restricted" ON public.property_documents
  FOR SELECT USING (
    uploaded_by = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'operations_manager']::admin_role_enum[])
  );

-- PROPOSALS: Visible only to proposer, receiver, or authorized support/admins
CREATE POLICY "proposals_participants_only" ON public.exchange_proposals
  FOR SELECT USING (
    proposer_id = auth.uid()
    OR receiver_id = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'customer_support']::admin_role_enum[])
  );

CREATE POLICY "proposals_insert_proposer" ON public.exchange_proposals
  FOR INSERT WITH CHECK (proposer_id = auth.uid());

CREATE POLICY "proposals_update_participants" ON public.exchange_proposals
  FOR UPDATE USING (proposer_id = auth.uid() OR receiver_id = auth.uid());

-- CONVERSATIONS & MESSAGES: Strictly restricted to participants
CREATE POLICY "conversations_participants" ON public.conversations
  FOR SELECT USING (participant_a = auth.uid() OR participant_b = auth.uid());

CREATE POLICY "messages_participants" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND (c.participant_a = auth.uid() OR c.participant_b = auth.uid())
    )
  );

CREATE POLICY "messages_insert_participant" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND (c.participant_a = auth.uid() OR c.participant_b = auth.uid())
    )
  );

-- EX LEDGER: Users read own ledger; rewards managers read all; inserts via server/service_role only
CREATE POLICY "ex_ledger_read_own_or_manager" ON public.ex_ledger
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'ex_rewards_manager', 'data_analyst']::admin_role_enum[])
  );

-- NOTIFICATIONS: Users read & mark own notifications
CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL USING (user_id = auth.uid());
