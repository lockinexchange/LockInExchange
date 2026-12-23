# Document 2 — RBAC Architecture & 21-Role Permission Matrix

## Role Categories
- **System Admin (2):** `super_admin`, `platform_admin`
- **Operations & Domain Managers (19):** `operations_manager`, `content_manager`, `listing_moderator`, `exchange_manager`, `giveaway_manager`, `community_manager`, `event_manager`, `vault_manager`, `vault_inventory_officer`, `csr_campaign_manager`, `ex_rewards_manager`, `exp_manager`, `business_verification_manager`, `school_programme_manager`, `school_programme_coordinator`, `customer_support`, `data_analyst`, `social_media_manager`, `ai_agent_supervisor`
- **Portal Roles (3):** `member`, `business`, `guest`

## Granular Permissions (20)
`users:read`, `users:suspend`, `listings:moderate`, `categories:manage`, `exchanges:investigate`, `communities:manage`, `events:approve`, `vault:review`, `vault:intake`, `vault:allocate`, `csr:manage`, `giveaways:manage`, `ex_ledger:adjust`, `business:verify`, `schools:manage`, `analytics:view`, `social:manage`, `ai_agents:supervise`, `roles:assign`, `audit_logs:read`.

## Enforcement Model
- **Server-side only:** `requireAdminPermission(permission)` in `src/lib/auth/admin-session.ts` checks `hasPermission(session.roles, permission)` after revalidating live `user_roles` and `profiles.account_status = 'active'`.
- **Zero client role trust:** Client-supplied `body.role` or `actorRole` is ignored in `/api/social`, `/api/vault`, `/api/csr`, `/api/school-applications`.
- **Zero empty-role fallback:** Removed all `admin.roles?.length ? admin.roles : ['super_admin']` fallbacks.
