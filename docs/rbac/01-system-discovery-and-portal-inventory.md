# Document 1 — System Discovery & Portal Inventory

**Platform:** Babbal Exchange (`https://www.babbalexchange.com`)
**Stack:** Next.js 15.5 (App Router), React 19, Supabase PostgreSQL + `@supabase/ssr` Auth, Vercel

## Discovered Portals (5)
1. **Public Discovery & Content Portal** (`/`, `/explore`, `/listings/[id]`, `/nearby`, `/matches`, `/how-it-works`, `/about`, `/legal`, `/help`, `/[country]/exchanges`, `/[country]/give-away`, `/ex-changeable`, `/exchange-vault`, `/founding-exchangers`, `/community-exchange`, `/business-exchange`, `/csr`)
   - **Auth:** Public (anonymous + authenticated).
   - **Data Scope:** Active listings, approved events, published CMS banners, approved CSR campaigns, physically stored/allocated Vault items.
2. **Listing Creation Funnel** (`/list`)
   - **Auth:** Guest (HMAC-SHA256 token) or Authenticated Supabase User.
   - **Data Scope:** Own newly created listing (`owner_id` bound server-side from `getAuthenticatedUser()`).
3. **Guest Listing Management Portal** (`/guest/manage`)
   - **Auth:** HMAC-SHA256 signed guest token (`GET`/`PATCH`) + Verified Supabase Session (`POST` claim).
4. **Registered Member Portal** (`/profile`, `/exp`, `/exchange`)
   - **Auth:** Authenticated Supabase Session (`getAuthenticatedUser()` + sign-in gate).
   - **Data Scope:** Strict `user.id` ownership isolation for Vault, ExP ledger, proposals, giveaways, and chat.
5. **Admin Operations & Intelligence Portal** (`/admin`)
   - **Auth:** `babbal_admin_session` HMAC cookie + live revalidation against `public.user_roles` & `public.profiles.account_status` + granular `requireAdminPermission()`.
