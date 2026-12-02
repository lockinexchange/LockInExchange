# STEP 8 — DEPLOYMENT, OPERATIONS & MANUALS

## 1. Environments (Staging & Production)
- **Staging:** `staging.lockinexchange.com` connected to a dedicated Supabase Staging project.
- **Production:** `lockinexchange.com` deployed on Vercel (or containerized Node.js) with Edge/CDN caching, connected to Supabase Production.
- **Secrets:** All secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GUEST_TOKEN_PEPPER`, `EMAIL_API_KEY`, `AI_MODEL_API_KEY`, OAuth client secrets) must be stored in the hosting provider's encrypted environment manager—never committed to Git.

## 2. Database Migrations & Backups
1. Link Supabase project: `supabase link --project-ref <PROJECT_REF>`
2. Push migrations: `supabase db push` (runs `0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_seed_data.sql`).
3. Enable Point-in-Time Recovery (PITR) and daily automated backups in Supabase Production.

## 3. Monitoring & Analytics
- **Error Tracking:** Configure `SENTRY_DSN` for server and client exception monitoring.
- **Acquisition Analytics:** Configure `NEXT_PUBLIC_GA4_MEASUREMENT_ID`. Never send PII, private chat, guest management links, or minor data to GA4.
- **Operational BI:** Use internal PostgreSQL KPIs in `/admin`.

## 4. Administrator & User Quick Manuals
- **Guests:** Visit `/list`, select *Guest (No Account)*, add up to 3 preferred exchange options, and save the private management link emailed to you. Claim your listings anytime from `/profile`.
- **Exchangers:** Browse `/explore`, click *Make Offer*, negotiate in `/exchange`, use **SHARE MY INFO** only when ready to share contact details, and both parties click *Confirm Exchange Completed* to earn **+100 EXs**.
- **Administrators:** Access `/admin` with assigned RBAC roles (`super_admin`, `listing_moderator`, `ex_rewards_manager`, `ai_agent_supervisor`, etc.). All sensitive actions and EX ledger adjustments are permanently audit-logged.
