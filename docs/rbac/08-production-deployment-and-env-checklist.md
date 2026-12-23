# Document 8 — Production Deployment & Environment Checklist

## Required Server Environment Variables (Vercel / Production)
Ensure all of the following are configured before deploying to production (fail-closed controls will reject unconfigured secrets):
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_SESSION_SECRET` (32+ byte random string, distinct from Supabase keys)
- `GUEST_TOKEN_PEPPER` (32+ byte random string)
- `SOCIAL_TOKEN_ENCRYPTION_KEY` (32+ byte random string for AES-256-GCM)
- `INBOUND_WEBHOOK_SECRET` (required for `/api/webhooks/inbound`)
- `META_APP_SECRET` & `META_WEBHOOK_VERIFY_TOKEN` (required for `/api/webhooks/meta`)

## Database Migration Step
Apply `supabase/migrations/0018_rbac_hardening_and_documentation.sql` to Supabase project `zsecmcqzlchtgpdqalew` via `supabase db push` or Supabase SQL Editor, then click **RUN COMPLETE RBAC AUDIT** in `/admin` to verify 100% PASS.
