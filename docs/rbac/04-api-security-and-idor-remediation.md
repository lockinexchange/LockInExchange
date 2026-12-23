# Document 4 — API Security & P0/P1 IDOR Remediation

| Endpoint | Vulnerability Fixed | Remediation |
|---|---|---|
| `POST /api/guest/manage` | Unauthenticated listing claim hijack | Enforces `requireAuthenticatedUser(req)` and binds `user.id` + `user.email`. |
| `POST /api/listings` | Arbitrary `body.ownerId` spoofing | Non-guest posts enforce `requireAuthenticatedUser(req)` and bind `owner_id = user.id`. |
| `PATCH /api/listings` | Missing granular permission | Enforces `requireAdminPermission('listings:moderate')` + audit log. |
| `GET/POST/PATCH /api/vault` | `scope=mine&ownerId=` IDOR & `super_admin` fallback | Enforces `requireAuthenticatedUser` for `mine`/`POST`/owner withdraw; granular `vault:*` permissions for staff. |
| `/api/proposals`, `/api/giveaways`, `/api/chat` | Zero auth & caller-supplied actor IDs | Enforces `requireAuthenticatedUser(req)` and binds `proposerId`/`requesterId`/`senderId`/`actorId` to `user.id`. |
| `/api/social` & OAuth callbacks | Trusted `body.role`; callbacks ignored `session` | Enforces `requireAdminPermission('social:manage')` on all handlers and callbacks. |
| `/api/cms`, `/api/events`, `/api/csr`, `/api/school-applications` | Missing granular checks & fallback roles | Enforces `communities:manage`, `events:approve`, `csr:manage`, `schools:manage`. |
| `/api/admin/ame`, `/api/admin/schools-crm`, `/api/admin/overview`, `/api/admin/seo-audit`, `/api/admin/auth-providers` | Session-only check | Enforces `social:manage`, `schools:manage`, `analytics:view`. |
| `/api/webhooks/inbound`, `/api/webhooks/meta` | Fail-open when secrets unset | Fail-closed (`503`) in production when secrets are unconfigured. |
