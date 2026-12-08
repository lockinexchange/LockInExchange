# Babbal Exchange — Active Session Context

**Last Updated:** 2026-12-08
**Project:** Babbal Exchange (`https://www.babbalexchange.com`)
**Repository:** `github.com/lockinexchange/LockInExchange` (`main`, HEAD `dbf4c88`)
**Production Deployment:** Vercel (`dpl_7UPJer9MMmk8B8AxixFhqCDnbTSc`) · Supabase (`zsecmcqzlchtgpdqalew`)

---

## 1. Brand & Product Rules (Non-Negotiable)
- **Official Brand:** Babbal Exchange (`https://www.babbalexchange.com`)
- **Main Slogan:** `Have This. Need That. EXCHANGE it.`
- **Official Public Contact & Reply-To Email:** `lockinexchange@gmail.com` (in `BRAND.supportEmail`, Footer, `/about`, `/legal`, Organization JSON-LD, Resend `reply_to`, and Supabase `school_crm_settings`).
- **Outbound Resend `From` Address:** `Babbal Exchange <hello@mail.babbalexchange.com>` (verified domain `mail.babbalexchange.com` via Hostinger DNS; replies route to `lockinexchange@gmail.com`).
- **100% Cashless:** Zero prices, asking prices, cash top-ups, or monetary fields anywhere (`assertNoMonetaryFields`).
- **Points Terminology:** `ExP` (Exchange Points) — non-monetary, dual-confirmed only. Never use deprecated `EXs` or `Lock In Exchange`.

---

## 2. Completed & Live Systems
1. **Core Platform & Persistence (Supabase PostgreSQL, 57 tables, 100% RLS):**
   - `/api/listings`, `/listings/[id]`, `/api/guest/manage`, `/api/nearby`, `/api/matches`, `/community-exchange`, `/business-exchange`, `/explore/[category]`, `/[country]/exchanges`, `/[country]/give-away`, and `/sitemap.xml` all wired to live Supabase `listings` + `listing_media` + `listing_preferences` + `guest_tokens`.
   - PostgREST category embeds explicitly disambiguated (`!listings_category_id_fkey`, `!listing_preferences_category_id_fkey`).
   - `/explore` reads and syncs URL query parameters (`?q`, `?category`, `?division`, `?intention`, `?city`).
2. **Admin-to-Public Live Synchronisation:**
   - **Homepage CMS & Banners (`/api/cms`, `AdminCmsManager.tsx`, `CmsBannerStrip.tsx`):** Hero badge, title, subtitle, primary/secondary CTA labels & links, and all 4 banner placements (`homepage_top`, `homepage_section`, `explore_top`, `schools_banner`) propagate live via Supabase + `revalidatePath`.
   - **EX Changeable Events & Schools (`/api/events`, `/api/school-applications`, `/ex-changeable`):** Community event proposals persist as `approval_status = 'pending'` (hidden publicly until approved); Admin-approved schools render publicly on `/ex-changeable#school` with private emails stripped.
   - **CSR Initiatives (`/api/csr`, `/csr`):** Dynamic Supabase query + `revalidatePath('/csr')`.
   - **Exchange Vault (`/api/vault`, `/exchange-vault`):** Only physically received / allocated items appear publicly.
   - **Listing Reports (`/api/reports`):** Public "Report Listing" persists to Supabase `audit_logs`.
3. **Nepal National Schools CRM Hub (`/admin` → `School CRM & SEO`):**
   - 28,840 Nepal institutions across 7 Provinces / 77 Districts in `public.nepal_school_prospects`, Esri Leaflet map, Resend live email dispatch (`reply_to: lockinexchange@gmail.com`), two-way inbound webhook (`/api/webhooks/inbound`), Gemini/NLP thread analyzer, and Calendar/ICS hub.
4. **Authentication & Social Publishing:**
   - **Sign-In:** Branded Google OAuth (`/api/auth/google/connect` → `signInWithIdToken`, displays Babbal Exchange) + Email auth. Facebook consumer login intentionally disabled.
   - **AME Auto-Publishing:** Instagram + Facebook Page scheduled cron (`/api/cron/social-publish`, daily 10:45 AM NPT) verified live.
   - **Security:** All admin API routes enforce `getServerAdminSession()` (HTTP 401 verified).

---

## 3. Verified Quality Baseline
- **Unit Tests:** `14/14` passing (`npm run test` — `src/lib/__tests__/ecosystem.test.ts`).
- **TypeScript & Build:** `0` errors (`npm run typecheck`), `61/61` Next.js 15 routes built cleanly.
- **Live E2E Forensic Audit:** `14/15` live checks passed on `https://www.babbalexchange.com` (Guest listing create → `/listings/[id]` → `/api/guest/manage` edit/remove → 404, zero-cash guard, pending event moderation, report logging, 7/7 admin 401 checks, brand/SEO checks). Full report saved in conversation artifact `forensic_public_website_audit_report.md`.

---

## 4. Pending / Optional Next Tasks (By Priority)
- **P2 — Migrate Remaining In-Memory Interactive Routes (`DEF-PUB-009`):** Wire `/api/proposals`, `/api/giveaways`, and `/api/chat` from in-memory `store` to existing Supabase tables (`exchange_proposals`, `proposal_items`, `giveaway_requests`, `conversations`, `messages`, `contact_share_audits`, `ex_ledger`) so offers, giveaways, and chat survive Vercel cold starts.
- **P3 — Live GA4 DebugView & Google Search Console (`DEF-PUB-010`):** Verify live event delivery inside GA4 DebugView and submit `https://www.babbalexchange.com/sitemap.xml` in Google Search Console once property access is connected.
- **P3 — Playwright Automated E2E Suite:** Add a dedicated `tests/e2e/` Playwright suite in-repo for CI regression coverage of public & mobile journeys.

---

## 5. Key Technical Lessons / Gotchas
- **PostgREST Dual FKs:** Both `listings` and `listing_preferences` have two foreign keys to `categories` (`category_id`, `subcategory_id`); always use explicit FK hints (`categories:categories!listings_category_id_fkey(...)`).
- **Supabase `events` Table:** `approval_status` CHECK constraint allows `'pending' | 'approved' | 'rejected' | 'completed'`; `organiser_id` is now nullable for public community proposals.
- **GitHub PAT Scope:** Do not commit `.github/workflows/*` (PAT lacks `workflow` scope). Always reset `git remote origin` URL after pushing.
