# Document 5 — Admin RBAC Hub & Live Audit Runbook

## Accessing the RBAC Hub
1. Sign in to `/admin` with a `super_admin` or `audit_logs:read` account.
2. Open the **RBAC & Live Audit** tab (`AdminRbacHub`).

## Capabilities
- **Live RBAC Audit (`RUN COMPLETE RBAC AUDIT`):** Executes `runCompleteRbacAudit()` via `POST /api/admin/rbac` (`action: 'run_audit'`), checking production secrets, `src/middleware.ts`, least-privilege matrix boundaries, `super_admin` presence, and migration `0018` schema status.
- **Users & Roles:** View all profiles + assigned `user_roles`, assign/revoke roles, and suspend/activate accounts (with self-lockout protection preventing removal of the last `super_admin` or self-suspension).
- **Role Matrix (21×20):** Inspect every role's exact permissions.
- **Security Audit Logs:** View login successes/failures, password changes, role assignments, and moderation events.
