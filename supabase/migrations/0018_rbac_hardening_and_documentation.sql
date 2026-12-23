-- ============================================================================
-- BABBAL EXCHANGE — MIGRATION 0018: RBAC HARDENING, RLS CLOSURE & AUDIT HUB
-- ============================================================================

-- 1. ENABLE ROW LEVEL SECURITY ON ALL 6 PREVIOUSLY UNPROTECTED TABLES
ALTER TABLE IF EXISTS public.business_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ex_reward_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.school_clubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_agent_logs ENABLE ROW LEVEL SECURITY;

-- 2. HARDEN SECURITY DEFINER FUNCTIONS WITH EXPLICIT search_path = ''
CREATE OR REPLACE FUNCTION public.has_admin_role(required_roles public.admin_role_enum[])
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = ANY(required_roles)
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = '';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname = 'get_nepal_school_coverage'
  ) THEN
    EXECUTE 'ALTER FUNCTION public.get_nepal_school_coverage() SET search_path = ''''';
    EXECUTE 'REVOKE ALL ON FUNCTION public.get_nepal_school_coverage() FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.get_nepal_school_coverage() TO authenticated, service_role';
  END IF;
END $$;

-- 3. RLS POLICIES FOR THE 6 NEWLY LOCKED TABLES
DROP POLICY IF EXISTS "business_team_members_select_own_or_admin" ON public.business_team_members;
CREATE POLICY "business_team_members_select_own_or_admin" ON public.business_team_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.business_profiles bp
      WHERE bp.id = business_id AND bp.owner_id = auth.uid()
    )
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'business_verification_manager', 'customer_support']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "business_team_members_manage_owner_or_admin" ON public.business_team_members;
CREATE POLICY "business_team_members_manage_owner_or_admin" ON public.business_team_members
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.business_profiles bp
      WHERE bp.id = business_id AND bp.owner_id = auth.uid()
    )
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'business_verification_manager']::public.admin_role_enum[])
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.business_profiles bp
      WHERE bp.id = business_id AND bp.owner_id = auth.uid()
    )
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'business_verification_manager']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "ex_reward_rules_read" ON public.ex_reward_rules;
CREATE POLICY "ex_reward_rules_read" ON public.ex_reward_rules
  FOR SELECT USING (
    is_active = TRUE
    OR public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'ex_rewards_manager', 'exp_manager']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "ex_reward_rules_admin_write" ON public.ex_reward_rules;
CREATE POLICY "ex_reward_rules_admin_write" ON public.ex_reward_rules
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'ex_rewards_manager', 'exp_manager']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'ex_rewards_manager', 'exp_manager']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "school_clubs_read" ON public.school_clubs;
CREATE POLICY "school_clubs_read" ON public.school_clubs
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "school_clubs_admin_write" ON public.school_clubs;
CREATE POLICY "school_clubs_admin_write" ON public.school_clubs
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'school_programme_manager', 'school_programme_coordinator']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'school_programme_manager', 'school_programme_coordinator']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "notification_templates_admin_only" ON public.notification_templates;
CREATE POLICY "notification_templates_admin_only" ON public.notification_templates
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'content_manager']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'content_manager']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "social_posts_admin_only" ON public.social_posts;
CREATE POLICY "social_posts_admin_only" ON public.social_posts
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'social_media_manager', 'content_manager']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'social_media_manager', 'content_manager']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "ai_agent_logs_admin_only" ON public.ai_agent_logs;
CREATE POLICY "ai_agent_logs_admin_only" ON public.ai_agent_logs
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'ai_agent_supervisor', 'operations_manager']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'ai_agent_supervisor', 'operations_manager']::public.admin_role_enum[])
  );

-- 4. PROFILE COLUMN-ESCALATION LOCK (PREVENT SELF-PROMOTION VIA CLIENT UPDATE)
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.role() = 'service_role' OR current_user = 'postgres' THEN
    RETURN NEW;
  END IF;

  IF public.has_admin_role(ARRAY['super_admin', 'platform_admin']::public.admin_role_enum[]) THEN
    RETURN NEW;
  END IF;

  IF NEW.user_type IS DISTINCT FROM OLD.user_type THEN
    RAISE EXCEPTION 'Permission denied: user_type cannot be modified directly.';
  END IF;
  IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
    RAISE EXCEPTION 'Permission denied: account_status cannot be modified directly.';
  END IF;
  IF NEW.is_founding_exchanger IS DISTINCT FROM OLD.is_founding_exchanger THEN
    RAISE EXCEPTION 'Permission denied: is_founding_exchanger cannot be modified directly.';
  END IF;
  IF NEW.founding_verified_at IS DISTINCT FROM OLD.founding_verified_at THEN
    RAISE EXCEPTION 'Permission denied: founding_verified_at cannot be modified directly.';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

DROP TRIGGER IF EXISTS trg_protect_profile_privileged_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileged_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_columns();

-- 5. CENTRAL RBAC PERSISTENCE TABLES
CREATE TABLE IF NOT EXISTS public.rbac_roles (
  role_key TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('system_admin', 'operations', 'member_portal')),
  description TEXT NOT NULL,
  hierarchy_level INTEGER NOT NULL DEFAULT 50,
  is_system_role BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rbac_permissions (
  permission_key TEXT PRIMARY KEY,
  resource TEXT NOT NULL,
  action TEXT NOT NULL,
  description TEXT NOT NULL,
  is_sensitive BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rbac_role_permissions (
  role_key TEXT NOT NULL REFERENCES public.rbac_roles(role_key) ON DELETE CASCADE,
  permission_key TEXT NOT NULL REFERENCES public.rbac_permissions(permission_key) ON DELETE CASCADE,
  access_level TEXT NOT NULL CHECK (
    access_level IN (
      'FULL_ACCESS', 'VIEW', 'CREATE', 'EDIT', 'DELETE',
      'APPROVE', 'PUBLISH', 'EXPORT', 'ASSIGN', 'NO_ACCESS'
    )
  ),
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (role_key, permission_key)
);

CREATE TABLE IF NOT EXISTS public.rbac_portal_policies (
  portal_key TEXT PRIMARY KEY,
  portal_name TEXT NOT NULL,
  route_pattern TEXT NOT NULL,
  auth_mode TEXT NOT NULL,
  allowed_roles TEXT[] NOT NULL DEFAULT '{}',
  required_permissions TEXT[] NOT NULL DEFAULT '{}',
  data_scope TEXT NOT NULL,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rbac_test_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  user_id UUID,
  assigned_role TEXT NOT NULL,
  user_type TEXT NOT NULL DEFAULT 'individual',
  portal_scope TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'pending_invite')),
  notes TEXT,
  last_verified_at TIMESTAMPTZ,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.rbac_audit_findings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id TEXT NOT NULL,
  check_key TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('PASS', 'FAIL', 'WARN')),
  details TEXT NOT NULL,
  remediation TEXT,
  checked_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.rbac_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rbac_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rbac_role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rbac_portal_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rbac_test_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rbac_audit_findings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "rbac_roles_admin_read" ON public.rbac_roles;
CREATE POLICY "rbac_roles_admin_read" ON public.rbac_roles
  FOR SELECT USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'operations_manager', 'data_analyst']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "rbac_roles_super_admin_write" ON public.rbac_roles;
CREATE POLICY "rbac_roles_super_admin_write" ON public.rbac_roles
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "rbac_permissions_admin_read" ON public.rbac_permissions;
CREATE POLICY "rbac_permissions_admin_read" ON public.rbac_permissions
  FOR SELECT USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'operations_manager', 'data_analyst']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "rbac_role_permissions_admin_read" ON public.rbac_role_permissions;
CREATE POLICY "rbac_role_permissions_admin_read" ON public.rbac_role_permissions
  FOR SELECT USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'operations_manager', 'data_analyst']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "rbac_role_permissions_super_admin_write" ON public.rbac_role_permissions;
CREATE POLICY "rbac_role_permissions_super_admin_write" ON public.rbac_role_permissions
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "rbac_portal_policies_admin_read" ON public.rbac_portal_policies;
CREATE POLICY "rbac_portal_policies_admin_read" ON public.rbac_portal_policies
  FOR SELECT USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'operations_manager']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "rbac_test_accounts_super_admin_only" ON public.rbac_test_accounts;
CREATE POLICY "rbac_test_accounts_super_admin_only" ON public.rbac_test_accounts
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin']::public.admin_role_enum[])
  );

DROP POLICY IF EXISTS "rbac_audit_findings_admin_only" ON public.rbac_audit_findings;
CREATE POLICY "rbac_audit_findings_admin_only" ON public.rbac_audit_findings
  FOR ALL USING (
    public.has_admin_role(ARRAY['super_admin', 'platform_admin', 'operations_manager', 'ai_agent_supervisor']::public.admin_role_enum[])
  )
  WITH CHECK (
    public.has_admin_role(ARRAY['super_admin']::public.admin_role_enum[])
  );

-- 6. SEED PORTAL POLICIES & CORE ROLES / PERMISSIONS
INSERT INTO public.rbac_portal_policies (portal_key, portal_name, route_pattern, auth_mode, allowed_roles, required_permissions, data_scope, notes)
VALUES
  ('public_discovery', 'Public Discovery & Content Portal', '/, /explore, /listings/[id], /nearby, /matches, /how-it-works, /about, /legal, /help', 'Public (Anonymous + Authenticated)', ARRAY['guest', 'member', 'business', 'school_coordinator', 'super_admin'], ARRAY[]::TEXT[], 'Public active listings, approved events, published CMS & CSR', 'Zero private PII, zero draft/paused listings'),
  ('listing_funnel', 'Listing Creation Funnel', '/list', 'Guest (HMAC Token) or Authenticated User', ARRAY['guest', 'member', 'business', 'school_coordinator'], ARRAY[]::TEXT[], 'Own created listing', 'Authenticated posts bind owner_id strictly from verified Supabase session'),
  ('guest_manage', 'Guest Listing Management Portal', '/guest/manage', 'HMAC-SHA256 Signed Guest Token (GET/PATCH) + Verified Supabase Session (POST Claim)', ARRAY['guest', 'member'], ARRAY[]::TEXT[], 'Single guest listing matching verified token_hash', 'Claiming requires verified Supabase user session matching guest_tokens.contact_email'),
  ('member_portal', 'Registered Member Portal (Profile / ExP / Exchange)', '/profile, /exp, /exchange', 'Authenticated Supabase Session', ARRAY['member', 'business', 'school_coordinator', 'super_admin'], ARRAY[]::TEXT[], 'Own profile, own ExP ledger, own proposals/giveaways/chat/vault', 'Unauthenticated users see sign-in gate; zero cross-user IDOR'),
  ('admin_portal', 'Admin Operations & Intelligence Portal', '/admin', 'Verified Admin Session + Active public.user_roles + Granular Permission', ARRAY['super_admin', 'platform_admin', 'operations_manager', 'content_manager', 'listing_moderator', 'exchange_manager', 'giveaway_manager', 'community_manager', 'event_manager', 'vault_manager', 'vault_inventory_officer', 'csr_campaign_manager', 'ex_rewards_manager', 'exp_manager', 'business_verification_manager', 'school_programme_manager', 'school_programme_coordinator', 'customer_support', 'data_analyst', 'social_media_manager', 'ai_agent_supervisor'], ARRAY['analytics:view'], 'Role-scoped operational tables & audit logs', 'Role switcher restricted to roles assigned to the authenticated admin')
ON CONFLICT (portal_key) DO UPDATE SET
  portal_name = EXCLUDED.portal_name,
  route_pattern = EXCLUDED.route_pattern,
  auth_mode = EXCLUDED.auth_mode,
  allowed_roles = EXCLUDED.allowed_roles,
  required_permissions = EXCLUDED.required_permissions,
  data_scope = EXCLUDED.data_scope,
  notes = EXCLUDED.notes,
  updated_at = NOW();

INSERT INTO public.rbac_roles (role_key, display_name, category, description, hierarchy_level, is_system_role)
VALUES
  ('super_admin', 'Super Admin', 'system_admin', 'Full unrestricted platform governance, RBAC assignment, security audit, and system configuration.', 100, TRUE),
  ('platform_admin', 'Platform Admin', 'system_admin', 'Full operational management across listings, users, CMS, AME, Vault, and schools (cannot assign roles).', 90, TRUE),
  ('operations_manager', 'Operations Manager', 'operations', 'Cross-functional moderation, exchange investigation, Vault allocation, and event approvals.', 80, TRUE),
  ('content_manager', 'Content Manager', 'operations', 'Manages homepage CMS, banners, communities, and social copy.', 65, TRUE),
  ('listing_moderator', 'Listing Moderator', 'operations', 'Moderates active/paused/removed listings and categories.', 60, TRUE),
  ('exchange_manager', 'Exchange Manager', 'operations', 'Investigates exchange proposals and moderates exchange listings.', 60, TRUE),
  ('giveaway_manager', 'Give Away Manager', 'operations', 'Oversees Give Away allocations and moderates Give Away listings.', 60, TRUE),
  ('community_manager', 'Community Manager', 'operations', 'Approves communities and reviews member profiles.', 55, TRUE),
  ('event_manager', 'Event Manager', 'operations', 'Approves EX Changeable events and allocates Vault items to events.', 60, TRUE),
  ('vault_manager', 'Vault Manager', 'operations', 'Reviews Exchange Vault submissions, oversees intake and event allocation.', 65, TRUE),
  ('vault_inventory_officer', 'Vault Inventory Officer', 'operations', 'Handles physical intake, QR tagging, storage, and event allocation.', 55, TRUE),
  ('csr_campaign_manager', 'CSR Campaign Manager', 'operations', 'Publishes and manages CSR circular impact campaigns.', 60, TRUE),
  ('ex_rewards_manager', 'Ex Rewards Manager', 'operations', 'Manages ExP reward rules and ledger adjustments.', 60, TRUE),
  ('exp_manager', 'ExP Manager', 'operations', 'Audits and adjusts ExP Exchange Points ledger.', 60, TRUE),
  ('business_verification_manager', 'Business Verification Manager', 'operations', 'Verifies B2B business profiles and team memberships.', 60, TRUE),
  ('school_programme_manager', 'School Programme Manager', 'operations', 'Full School CRM, outreach emails, approvals, and event coordination.', 65, TRUE),
  ('school_programme_coordinator', 'School Programme Coordinator', 'operations', 'Coordinates school applications and Nepal School CRM outreach.', 55, TRUE),
  ('customer_support', 'Customer Support', 'operations', 'Read-only member lookup, exchange dispute investigation, and listing moderation.', 50, TRUE),
  ('data_analyst', 'Data Analyst', 'operations', 'Read-only analytics, SEO audit, and platform metrics.', 45, TRUE),
  ('social_media_manager', 'Social Media Manager', 'operations', 'Manages AME campaigns, creatives, OAuth connections, and social publishing.', 60, TRUE),
  ('ai_agent_supervisor', 'AI Agent Supervisor', 'operations', 'Supervises AME AI agents and inspects AI/audit logs.', 60, TRUE),
  ('member', 'Registered Member', 'member_portal', 'Authenticated community exchanger managing own listings, proposals, giveaways, chat, and ExP.', 20, TRUE),
  ('business', 'Business Member', 'member_portal', 'Authenticated B2B exchanger with business profile and team capabilities.', 25, TRUE),
  ('guest', 'Guest Lister', 'member_portal', 'Unauthenticated lister holding an HMAC-signed single-listing management token.', 10, TRUE)
ON CONFLICT (role_key) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  category = EXCLUDED.category,
  description = EXCLUDED.description,
  hierarchy_level = EXCLUDED.hierarchy_level;

INSERT INTO public.rbac_permissions (permission_key, resource, action, description, is_sensitive)
VALUES
  ('users:read', 'users', 'read', 'View member directory and non-secret profile metadata', FALSE),
  ('users:suspend', 'users', 'suspend', 'Suspend or reactivate user accounts', TRUE),
  ('listings:moderate', 'listings', 'moderate', 'Pause, activate, remove, or switch listing intentions', FALSE),
  ('categories:manage', 'categories', 'manage', 'Create or update exchange categories', FALSE),
  ('exchanges:investigate', 'exchanges', 'investigate', 'Inspect exchange proposals and disputes', FALSE),
  ('communities:manage', 'communities', 'manage', 'Approve and manage community hubs and CMS announcements', FALSE),
  ('events:approve', 'events', 'approve', 'Approve or reject EX Changeable events', FALSE),
  ('vault:review', 'vault', 'review', 'Review and approve Exchange Vault submissions', FALSE),
  ('vault:intake', 'vault', 'intake', 'Record physical Vault intake, QR codes, and storage zones', TRUE),
  ('vault:allocate', 'vault', 'allocate', 'Allocate Vault inventory to EX Changeable events', FALSE),
  ('csr:manage', 'csr', 'manage', 'Create and update CSR campaigns', FALSE),
  ('giveaways:manage', 'giveaways', 'manage', 'Oversee Give Away requests and allocations', FALSE),
  ('ex_ledger:adjust', 'ex_ledger', 'adjust', 'Adjust ExP Exchange Points ledger', TRUE),
  ('business:verify', 'business', 'verify', 'Verify business profiles and B2B accounts', TRUE),
  ('schools:manage', 'schools', 'manage', 'Manage school applications and Nepal School CRM outreach', FALSE),
  ('analytics:view', 'analytics', 'view', 'View admin overview metrics, SEO audits, and reports', FALSE),
  ('social:manage', 'social', 'manage', 'Manage AME campaigns, OAuth social connections, and publishing', TRUE),
  ('ai_agents:supervise', 'ai_agents', 'supervise', 'Supervise AI agents and review AI execution logs', FALSE),
  ('roles:assign', 'roles', 'assign', 'Assign/revoke admin roles, edit RBAC matrix, manage test accounts', TRUE),
  ('audit_logs:read', 'audit_logs', 'read', 'View security audit logs and run live RBAC audits', TRUE)
ON CONFLICT (permission_key) DO UPDATE SET
  resource = EXCLUDED.resource,
  action = EXCLUDED.action,
  description = EXCLUDED.description,
  is_sensitive = EXCLUDED.is_sensitive;
