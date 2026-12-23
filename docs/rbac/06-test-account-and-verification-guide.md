# Document 6 — Test Account & Verification Guide

## Test Account Register (`rbac_test_accounts`)
- Test accounts can be registered in `/admin` → **RBAC & Live Audit** → **Test Accounts**.
- **Zero Plaintext Passwords:** The register stores only `label`, `email`, `assigned_role`, `portal_scope`, and `status` (`pending_invite` / `active` / `suspended`). Passwords or hashes are never stored or displayed.

## Automated Verification Suite (`src/lib/__tests__/rbac.test.ts`)
Run `npm run test` to verify:
- Granular `hasPermission()` boundaries across `super_admin`, `data_analyst`, `customer_support`, `vault_manager`, and `social_media_manager`
- Fail-closed webhook signature checks & crypto secret requirements
- Unauthenticated 401 rejections on protected admin & member endpoints
- Live RBAC Audit Engine (`runCompleteRbacAudit`) execution and scoring
