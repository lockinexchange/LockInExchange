# Document 3 — Database RLS & Migration `0018_rbac_hardening_and_documentation.sql`

## Key Database Hardening Controls
1. **RLS Enabled on 6 Previously Unprotected Tables:**
   - `public.business_team_members`
   - `public.ex_reward_rules`
   - `public.school_clubs`
   - `public.notification_templates`
   - `public.social_posts`
   - `public.ai_agent_logs`
2. **Profile Column-Escalation Lock:**
   - `trg_protect_profile_privileged_columns` (`BEFORE UPDATE` on `public.profiles`) blocks non-service-role/non-super-admin updates to `user_type`, `account_status`, `is_founding_exchanger`, and `founding_verified_at`.
   - `profiles_update_own` updated with `WITH CHECK (auth.uid() = id)`.
3. **`SECURITY DEFINER` Hardening:**
   - `public.has_admin_role()` and `public.get_nepal_school_coverage()` locked with `SET search_path = ''`; anonymous RPC execute revoked from `get_nepal_school_coverage()`.
4. **Central RBAC Persistence Tables:**
   - `rbac_roles`, `rbac_permissions`, `rbac_role_permissions`, `rbac_portal_policies`, `rbac_test_accounts`, `rbac_audit_findings` (all RLS-enabled and seeded idempotently).
