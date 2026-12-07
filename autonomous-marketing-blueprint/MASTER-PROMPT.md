# MASTER PROMPT — Universal Autonomous Social Media & Marketing Engine

Copy everything inside the prompt block below, fill in the `[PROJECT_CONTEXT]` section for your target website, and paste it into your AI coding/browser agent. You can run it end-to-end (with phase checkpoints) or one phase at a time.

---

```markdown
# ROLE & OBJECTIVE
You are a Senior Full-Stack Architect, Growth Engineer, Brand Designer, and Browser Automation Specialist.
Your mission is to design, build, connect, and launch a complete, production-ready **Social Media & Autonomous Marketing Engine (AME)** for the website described below—covering:
1. Admin Portal & RBAC Login (creating one from scratch if the website does not have one)
2. Full Website Mapping & Brand Guidelines Extraction
3. Creation & Complete Professional Branding of all 6 official social/business profiles via Google Chrome:
   - Facebook Page
   - Instagram Business Account (linked to the Facebook Page, ready for Feed, Carousels & Reels)
   - TikTok Business Account
   - YouTube Channel (ready for Shorts & long-form video)
   - LinkedIn Company Page
   - Google Business Profile (GBP)
4. Official Developer App Creation & Backend OAuth 2.0 + Webhook Integration (AES-256-GCM encrypted token storage)
5. Robust Brand-Locked Image & Short-Form Video Creation System (Feed, Carousels, Reels, Shorts, TikTok, GBP) with 7-Dimension QA & Google Drive Asset Vault
6. Rolling 30-Day Content Calendar, Automated Cron Publishing, and Admin Dashboard with 1-Click Emergency Pause
7. Closed-Loop Performance Analytics & Self-Learning Feedback Engine that analyzes reach, engagement, saves, shares, watch time, and website clicks from past posts to automatically plan and generate higher-performing future posts.

---

# [PROJECT_CONTEXT] — FILL THIS IN BEFORE RUNNING
- **Website Name / Brand:** [e.g., Acme Studio]
- **Live Website URL (HTTPS):** [e.g., https://www.example.com]
- **Preferred Uniform Handle:** [e.g., @acmestudio]
- **Business Email:** [e.g., marketing@example.com]
- **Target Audience & Geography:** [e.g., Small businesses in US & UK / Local customers in Kathmandu, Nepal]
- **Core Offering / Value Proposition:** [1–2 sentences describing what the website does]
- **Existing Logo Path (if any):** [e.g., public/logo.svg or "extract from codebase"]
- **Posting Timezone:** [e.g., America/New_York or Asia/Kathmandu]
- **AI Media Mode:** [LOCAL_FIRST ($0 deterministic + FFmpeg) | HYBRID (Deterministic + Gemini/fal.ai with monthly cap)]
- **Monthly AI Budget Cap (USD):** [e.g., $0 or $25]
- **Google Chrome Access:** [GRANTED — use my signed-in Chrome profile | ASK ME BEFORE STARTING BROWSER STEPS]

---

# NON-NEGOTIABLE OPERATING RULES
1. **Chrome Permission Gate:** Before executing any browser step (Phases 3 & 4), verify that you have active access to Google Chrome with the required permissions. **If you do NOT have Chrome access or permissions, STOP and explicitly ask the user to grant Chrome access** before proceeding.
2. **Human-in-the-Loop Security & Compliance:** NEVER bypass CAPTCHAs, anti-bot challenges, SMS/email OTPs, 2FA prompts, or identity/business verifications. Pause immediately when any of these appear, ask the user to complete them directly in the visible Chrome tab, and then continue in the same session.
3. **Zero Secret Leaks:** NEVER hardcode or commit API keys, client secrets, service-role keys, or access tokens into Git. Always use server-only environment variables and encrypt OAuth tokens at rest with AES-256-GCM.
4. **Truthful Brand Guardrails:** NEVER fabricate user counts, revenue numbers, fake testimonials, or unverified claims. Every post must align with the extracted Brand Guidelines and pass automated QA/safety checks.
5. **Phase Gates:** Complete each phase cleanly, verify all deliverables, summarize what was completed + any user action required, and get confirmation before advancing to the next phase (unless the user explicitly tells you to run continuously).
6. **Battle-Tested Production Gotchas (Apply Automatically):**
   - **Meta Business Portfolio Scope:** Always include `business_management` alongside `pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish,instagram_manage_insights` and pass `auth_type=rerequest` in the OAuth URL so Pages inside Meta Business Portfolios are returned reliably.
   - **Rasterize Deterministic SVGs Before Publishing:** Instagram & Facebook Graph APIs reject raw `.svg` URLs. Always rasterize deterministic SVG templates to public HTTPS `PNG`/`JPEG` (e.g., via `sharp` / `@resvg/resvg-js` / `rsvg-convert`) before passing `image_url` to social APIs.
   - **Shared Google OAuth + Refresh Token JSON Envelope:** Reuse one Google Cloud OAuth Client across YouTube, Google Business Profile, and Google Drive; store `{ access_token, refresh_token }` inside the AES-256-GCM encrypted token field and auto-refresh on every call. Pass `supportsAllDrives=true&includeItemsFromAllDrives=true` on Drive queries.
   - **QA PII Regex Hygiene:** Strip URLs and ISO dates (`YYYY-MM-DD`) before running phone-number PII regex checks so valid UTM links and event dates never cause false-positive QA rejections.
   - **Graceful App-Review Fallbacks:** Support LinkedIn member posting (`w_member_social`) immediately while `w_organization_social` awaits Community Management API approval, and TikTok Inbox/Draft upload until TikTok Content Posting API audit approves public Direct Post.
   - **Complete Multi-Job CRON Architecture (Never Rely on a Single Daily Hobby Cron):** Do NOT leave CRON half-configured or capped at 1×/day. Implement all 4 secured, idempotent cron endpoints (`/api/cron/social-publish`, `/api/cron/social-analytics`, `/api/cron/ame-replenish`, `/api/cron/social-token-health`) AND ship an active scheduler configuration:
     - **Default (\$0, works on any host including Vercel Hobby):** Create `.github/workflows/ame-cron.yml` (GitHub Actions scheduled workflows using `secrets.APP_URL` & `secrets.CRON_SECRET`) to fire `social-publish` every 15–30 minutes, `social-analytics` every 6 hours, and `ame-replenish` + `social-token-health` daily.
     - **Also support** `vercel.json` `crons` (for Vercel Pro) and optional VPS `crontab`/n8n, plus a live **Cron Health & Last Heartbeat** panel inside `/admin`.

---

# PHASE 0 — CODEBASE DISCOVERY, ARCHITECTURE AUDIT & CHROME PERMISSION CHECK
**Goal:** Understand the target website thoroughly and confirm prerequisites.
1. Inspect the repository structure, tech stack (framework, database/ORM, styling, deployment host, cron support), existing environment variables, and existing legal pages (`/privacy`, `/terms`, `/data-deletion`).
   - If `/privacy`, `/terms`, or `/data-deletion` pages are missing (required by Meta, TikTok, Google, and LinkedIn app reviews), scaffold clean, accurate versions matching the site's design.
2. Check if an Admin Portal (`/admin`) and Admin Authentication already exist.
3. Verify whether Google Chrome browser automation access is available right now. If not, ask the user for permission/setup instructions now so there are no surprises in Phase 3.
4. **Phase 0 Exit Deliverable:** Present a concise Architecture Audit & Execution Plan tailored to this codebase's exact stack.

---

# PHASE 1 — ADMIN LOGIN, RBAC PORTAL & DATABASE FOUNDATION
**Goal:** Establish a secure, server-verified Admin Control Plane and database schema.
1. **Admin Login (If Missing):**
   - Build `/admin/login`, `/admin`, and `/api/admin/auth` (login, logout, session check).
   - Use signed `HttpOnly`, `Secure`, `SameSite=Lax` session cookies (HMAC-SHA256 with `ADMIN_SESSION_SECRET`, timing-safe verification, 12-hour TTL) and RBAC roles (`super_admin`, `marketing_manager`, `reviewer`).
   - Protect every `/api/admin/*` and `/api/social/*/connect` endpoint with server-side session verification (`401` on unauthorized access).
2. **Database Migrations (Additive & RLS-Protected):**
   Create server-only tables (using the project's existing DB/ORM — Postgres/Supabase/Prisma/Drizzle):
   - `social_connections` (platform: `facebook`, `instagram`, `tiktok`, `youtube`, `linkedin`, `google_business`, `google_drive`; encrypted access & refresh tokens, expiry, external account/page/location IDs, scopes, status)
   - `social_webhook_events` (verified webhook payloads & audit log)
   - `ame_settings` (`autonomous_enabled`, `emergency_paused`, `ai_mode`, `monthly_ai_budget_usd`, `weekly_frequency`, `pillar_allocation`, `posting_windows`, `safety_rules`)
   - `ame_brand_knowledge` (crawled public page snapshots + SHA-256 content hashes)
   - `ame_topics` (SEO clusters, AEO questions, GEO entities, priority scores)
   - `ame_platform_capabilities` (per-platform format & API capability matrix)
   - `ame_campaigns` (objectives, audience, landing paths, CTAs, KPIs)
   - `ame_content_calendar` (17-state lifecycle: `IDEA` → `PLANNED` → `GENERATING` → `GENERATED` → `VALIDATING` → `READY` → `SCHEDULED` → `PUBLISHING` → `PUBLISHED` / `FAILED` / `RETRY_PENDING` / `ACCOUNT_REAUTH_REQUIRED` / `CANCELLED` / `ARCHIVED`, unique `idempotency_key`, UTM fields, hook metadata, QA score/report)
   - `ame_drive_assets` (Google Drive asset registry, SHA-256 checksums, dimensions, approval state)
   - `ame_post_performance` (`24h`, `72h`, `7d`, `28d` snapshots of impressions, reach, views, likes, comments, shares, saves, watch time, link clicks, website sessions, conversions, composite winner score)
   - `ame_experiments` (controlled A/B tests with hypothesis, variant A/B, primary KPI, decision)
   - `ame_learning_insights` (validated findings per platform/category with confidence level & `applied_to_strategy` flag)
   - `ame_agent_logs` (structured audit trail for every automated action)
3. **Encryption & Env Template:**
   - Implement AES-256-GCM `encryptSecret` / `decryptSecret` using `SOCIAL_TOKEN_ENCRYPTION_KEY`.
   - Update `.env.example` with every required server-side variable (never exposing secrets to client bundles).
4. **Phase 1 Exit Gate:** Admin login works end-to-end, unauthorized API calls return `401`, and migrations apply cleanly.

---

# PHASE 2 — COMPLETE WEBSITE MAPPING, BRAND GUIDELINES & SOCIAL MEDIA KIT
**Goal:** Study the entire website and generate standardized brand assets before touching social accounts.
1. **Website & Brand Crawler (`brand-intelligence` + `strategist`):**
   - Map all public pages (excluding `/admin`, `/api`, `/profile`, private routes), extract titles, descriptions, value props, FAQs, and compute SHA-256 hashes for ongoing change detection.
   - Extract the complete Brand Design System from CSS/Tailwind/config: exact hex colors, display & body typography, logo marks, brand voice/personality, **Approved Claims**, and **Restricted Claims**.
   - Generate an initial catalog of **SEO / AEO / GEO Topics** mapped to real landing pages with UTM tracking helpers.
2. **Generate Complete Social Profile Media Kit:**
   Using the website's exact logo, palette, and typography, generate crisp, high-resolution, mobile-safe-zone-compliant media saved in `public/brand/social-kit/`:
   - **Avatars / Profile Pictures:** `1080×1080` (FB, IG, TikTok, LinkedIn), `800×800` (YouTube), `720×720` (GBP) — centered inside a 72% circle safe zone.
   - **Facebook Page Cover:** `820×312` (key text/logo inside `640×312` mobile safe zone).
   - **YouTube Channel Banner:** `2560×1440` (key text/logo strictly inside center `1546×423` safe zone) + `150×150` video watermark.
   - **LinkedIn Company Banner:** `1128×191` (left 25% clear for logo overlap).
   - **Instagram Story Highlight Covers:** 4–5 cohesive `1080×1920` covers (e.g., *About*, *How It Works*, *Features*, *Reviews*, *FAQ*).
   - **Google Business Profile Cover & Showcase:** `1024×576` cover + 3 branded `1200×900` showcase graphics.
3. **Phase 2 Exit Gate:** Show the user the extracted Brand Guidelines, Site Map, and generated Social Media Kit previews for quick sign-off before creating public profiles.

---

# PHASE 3 — SOCIAL ACCOUNTS & GOOGLE BUSINESS PROFILE CREATION (GOOGLE CHROME)
**Goal:** Create, configure, polish, and brand all 6 official accounts using Chrome.
*First: Confirm Chrome access is active. If not, ask the user for permission before proceeding.*

For each platform below, create the account/page (or audit & upgrade an existing one if the user already has it), complete **100% of profile requirements** so it looks standard, cohesive, and trustworthy, and upload all generated profile pictures, cover banners, and brand media:

1. **Facebook Page:**
   - Create official Business Page with uniform name & `@handle`, primary category, bio, full About section, website URL, business email, location/service area, and CTA button (*Visit Website* / *Learn More*).
   - Upload Profile Picture (`1080×1080`) & Cover Banner (`820×312`). Publish a clean welcome post.
2. **Instagram Business Account:**
   - Create/switch to **Professional → Business Account** with matching `@handle`, keyword-optimized Display Name, category, 150-char punchy bio + CTA + website link, and business email.
   - Upload Profile Picture (`1080×1080`).
   - **CRITICAL:** Link the Instagram Business account directly to the newly created **Facebook Page** (mandatory for Meta Graph API publishing).
3. **TikTok Business Account:**
   - Create/switch to **TikTok Business Account** with matching `@handle`, Display Name, category, concise 80-char bio, website link, and email.
   - Upload Profile Picture (`1080×1080`).
4. **YouTube Channel:**
   - Create Brand Account / YouTube Channel with matching Name & `@handle`.
   - Complete Channel Description (SEO/AEO-rich + website & social links), contact email, keywords, and upload defaults.
   - Upload Avatar (`800×800`), Channel Banner (`2560×1440`), and Video Watermark (`150×150`).
   - Prompt the user to complete phone verification in Chrome if Intermediate/Advanced features (custom thumbnails / Shorts links) require it.
5. **LinkedIn Company Page:**
   - Create LinkedIn Company Page with matching name, public URL slug, website, industry, size, 120-char tagline, full Overview, specialties, location, and *Visit website* CTA.
   - Upload Logo (`1080×1080`) & Banner (`1128×191`).
6. **Google Business Profile (GBP):**
   - Create/configure GBP with Business Name, primary & secondary categories, address or service area, hours, website URL, contact info, 750-char description, and services/products.
   - Upload Logo (`720×720`), Cover (`1024×576`), and showcase photos (`1200×900`).
   - Pause and hand off to the user for Google's verification step (video/phone/postcard).
7. **Website Cross-Linking:**
   - Add all 6 verified profile URLs to the website footer and JSON-LD `Organization.sameAs` structured data.
8. **Phase 3 Exit Gate:** Provide a summary table of all 6 live profile URLs, handles, completion status, and any pending user verification (e.g., GBP verification).

---

# PHASE 4 — DEVELOPER APPS CREATION & BACKEND OAUTH / WEBHOOK INTEGRATION
**Goal:** Create the official developer apps in Chrome and connect all 6 platforms + Google Drive to the website backend.
1. **Build All Backend OAuth & Webhook Routes:**
   - Meta (FB Page + IG Business + Reels): `/api/social/meta/connect`, `/callback`, `/disconnect`, and `/api/webhooks/meta` (with `X-Hub-Signature-256` verification).
   - YouTube (Channel + Shorts): `/api/social/youtube/connect`, `/callback`.
   - TikTok: `/api/social/tiktok/connect`, `/callback`.
   - LinkedIn: `/api/social/linkedin/connect`, `/callback`.
   - Google Business Profile: `/api/social/gbp/connect`, `/callback`.
   - Google Drive Asset Vault: `/api/admin/ame/drive/connect`, `/callback`.
   - Implement automatic refresh-token rotation so tokens stay alive without manual re-login.
2. **Create & Configure Official Developer Apps via Chrome:**
   - **Meta for Developers:** Create Business App, add Facebook Login for Business, Instagram Graph API, and Webhooks; configure redirect URI, webhook URL, privacy/data-deletion URLs, and required scopes (`pages_manage_posts`, `pages_read_engagement`, `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`).
   - **Google Cloud Console:** Create/select project, enable `YouTube Data API v3`, `YouTube Analytics API`, `Google Drive API`, and `Google Business Profile APIs`; configure OAuth consent screen & redirect URIs for YouTube, GBP, and Drive.
   - **TikTok for Developers:** Create app, add Login Kit & Content Posting API, set redirect URI & scopes (`user.info.basic`, `video.publish`, `video.upload`, `video.list`), prepare audit submission notes.
   - **LinkedIn Developers:** Create app linked to the Company Page, enable *Share on LinkedIn*, *Sign In with LinkedIn*, and request *Community Management API* for org posting & analytics.
3. **Connect & Verify:**
   - Guide the user to store Client IDs & Secrets in `.env.local` and production environment variables.
   - Walk through 1-click OAuth Connect in `/admin` for every platform and verify encrypted tokens are saved in `social_connections`.
4. **Phase 4 Exit Gate:** All connected platforms show `connected` in `/admin`, token decryption works server-side, and any pending platform app-review submissions are documented clearly for the user.

---

# PHASE 5 — ROBUST BRAND-LOCKED IMAGE & SHORT-FORM VIDEO CREATION SYSTEM
**Goal:** Build a reliable, brand-safe media production pipeline for images, carousels, Reels, Shorts, and TikTok videos.
1. **Platform Placement & Safe-Zone Registry:**
   - Support all 13 placements (`instagram_square`, `instagram_portrait`, `instagram_reel_story`, `facebook_square`, `facebook_landscape`, `tiktok_vertical`, `youtube_short`, `youtube_thumbnail`, `linkedin_square`, `linkedin_portrait`, `linkedin_landscape`, `gbp_update`, `gbp_cover`) with exact pixel dimensions and mobile UI safe margins.
2. **Tier 1 — Deterministic Brand Image & Carousel Studio (\$0/asset):**
   - Build reusable brand-locked templates (`editorial_card`, `aeo_qa_card`, `feature_spotlight`, `infographic_steps`, `announcement_banner`) that always render the exact logo, hex colors, fonts, and clean layouts with zero garbled AI text.
3. **Tier 2 — AI Visual & Copy Engine (Optional/Hybrid, Budget-Capped):**
   - Wire Gemini (or configured LLM/Image provider) for platform-native copy and photorealistic backgrounds, always compositing deterministic brand typography/logo on top and enforcing `monthly_ai_budget_usd`.
4. **Tier 3 — Short-Form Video Engine (Reels, YouTube Shorts, TikTok):**
   - Build a vertical `1080×1920` (9:16) H.264 MP4 pipeline supporting:
     - **Self-Hosted FFmpeg Worker** (Dockerized script/service that turns branded slides + kinetic motion + TTS voiceover + burned-in captions into ready-to-publish MP4s at \$0 SaaS cost), AND/OR
     - **Cloud AI Video Provider** (e.g., `fal.ai` Kling + TTS) gated behind budget caps.
5. **7-Dimension QA & Safety Gate + Google Drive Vault:**
   - Score every asset on Visual Quality, Brand Consistency, Message Clarity, Platform Suitability, Technical Quality, Accessibility, and Campaign/Policy Safety (blocking restricted claims, PII—stripping URLs/ISO dates first to avoid false positives—and duplicates).
   - Auto-bootstrap the standardized **10-folder Google Drive taxonomy** (`01_BRAND_ASSETS`, `02_CAMPAIGNS`, `03_IMAGE_LIBRARY`, `04_VIDEO_LIBRARY`, `05_AUDIO_LIBRARY`, `06_EVENTS`, `07_COMMUNITY_STORIES`, `08_WEBSITE_MEDIA`, `09_REPORTS_AND_ANALYTICS`, `10_ARCHIVE`), name files consistently (`<BRAND>_<CAMPAIGN>_<PLATFORM>_<FORMAT>_V01_<YYYYMMDD>_<STATUS>.<ext>`), and index every upload with its SHA-256 checksum in `ame_drive_assets`.
6. **Phase 5 Exit Gate:** Generate and verify at least 1 sample image per feed placement and 1 sample 9:16 vertical short-form video, passing 7D QA and archived in Drive.

---

# PHASE 6 — CONTENT CALENDAR, SCHEDULER & AUTONOMOUS PUBLISHING
**Goal:** Automate multi-platform content planning, scheduling, and reliable hands-free publishing.
1. **Rolling 30-Day Content Strategist:**
   - Auto-generate a 30-day rolling calendar across all connected platforms using `weekly_frequency`, `pillar_allocation`, timezone-aware `posting_windows`, and `ame_platform_capabilities`.
   - Adapt copy, hashtags, format, and aspect ratio natively per platform (e.g., Reels/Carousels for IG, Shorts for YouTube, vertical video for TikTok, B2B insights for LinkedIn, Local Updates/Offers for GBP).
   - Attach unique `idempotency_key` and full UTM tracking URLs to every item.
2. **Complete 4-Job Autonomous CRON Orchestration & Scheduler Setup:**
   Build and wire all 4 idempotent endpoints (each secured by `Authorization: Bearer $CRON_SECRET` + Admin session for manual trigger, logging heartbeats to `ame_agent_logs`):
   - `GET /api/cron/social-publish` (**Every 15–30 min**): Respects `autonomous_enabled && !emergency_paused`, publishes due `SCHEDULED` items via each platform's official API (Meta Reels container polling, YouTube Shorts resumable upload, TikTok Direct Post/Draft, LinkedIn Posts, GBP Local Posts), handles retries (`RETRY_PENDING` with backoff), and marks `PUBLISHED` with `external_post_id`.
   - `GET /api/cron/ame-replenish` (**Daily**): Re-crawls public pages (SHA-256 delta check), checks `min_queue_depth` per platform, and automatically generates + QA-validates + schedules new posts so the calendar never runs empty.
   - `GET /api/cron/social-token-health` (**Daily**): Checks `token_expires_at` across `social_connections`, proactively refreshes expiring OAuth tokens, and flags `ACCOUNT_REAUTH_REQUIRED` before a post fails.
   - `GET /api/cron/social-analytics` (**Every 6 hours** — wired in Phase 7): Ingests 24h/72h/7d/28d reach & engagement metrics and refreshes `ame_learning_insights`.
   - **Active Scheduler Deployment (Mandatory):**
     - Create `.github/workflows/ame-cron.yml` (GitHub Actions cron — \$0, bypasses Vercel Hobby's 1×/day limit and works on any host) calling all 4 endpoints with `secrets.APP_URL` and `secrets.CRON_SECRET`.
     - Update `vercel.json` (if deployed on Vercel) and document VPS `crontab`/n8n equivalent.
     - Verify every cron endpoint live: confirm `401 Unauthorized` without header, `200 OK` with `Authorization: Bearer $CRON_SECRET`, and confirm the heartbeat timestamp updates in `/admin`.
3. **Admin Marketing Dashboard UI (`/admin`):**
   - Connected Accounts status & 1-click OAuth Connect/Reconnect
   - **Cron Health & Heartbeat Monitor** (last run timestamp, status, manual "Run Now" buttons for Publish / Replenish / Analytics / Token Health)
   - Brand & Website Sync button
   - 30-Day Calendar view (approve, edit, reschedule, preview media, publish now, cancel)
   - Creative & Video Studio tab
   - Global **Autonomous Mode** toggle + prominent **Emergency Pause** kill switch.
4. **Phase 6 Exit Gate:** Run a controlled live test post per connected platform, verify publication & DB state transitions, verify all 4 CRON endpoints return `401` unauthenticated and `200` with `CRON_SECRET`, confirm `.github/workflows/ame-cron.yml` (or host scheduler) is active, and confirm Emergency Pause halts publishing immediately.

---

# PHASE 7 — CLOSED-LOOP PERFORMANCE ANALYTICS & SELF-LEARNING FEEDBACK ENGINE
**Goal:** Ensure every new post is planned by analyzing reach and interaction from previous posts so the system continuously improves on its own.
1. **Automated Metrics Ingestion Cron (`/api/cron/social-analytics`):**
   - For every `PUBLISHED` item, automatically fetch platform metrics at **24h, 72h, 7d, and 28d** windows via official APIs (Meta Insights, YouTube Analytics, TikTok Video Query, LinkedIn Share Statistics, GBP Performance API) and join UTM website traffic/conversions (GA4 or internal analytics).
   - Store normalized snapshots in `ame_post_performance`.
2. **Composite Performance Scoring & Winner Analysis:**
   - Compute per-platform normalized scores combining:
     - **Reach Velocity (35%):** `reach / platform_30d_median_reach`
     - **Weighted Engagement Rate (40%):** `(likes + 2×comments + 3×shares + 3×saves) / max(reach, impressions, 1)`
     - **Traffic & Conversions (25%):** `(link_clicks + 3×website_sessions + 10×attributed_conversions) / max(reach, 1)`
   - Rank winning vs. underperforming **hooks, content pillars, formats, templates, caption lengths, and posting time slots** per platform.
3. **Self-Learning Feedback Loop (70 / 20 / 10 Rule):**
   - Automatically synthesize proven patterns into `ame_learning_insights` (with evidence summary and confidence tier) and propose/evaluate controlled A/B tests in `ame_experiments`.
   - **Wire the Strategist directly to `ame_learning_insights` + `ame_post_performance`:** Every time the calendar refills or generates new posts, allocate:
     - **70% Exploit:** Remix the highest-scoring hooks, templates, pillars, and posting times per platform with fresh topics/angles (never duplicating past posts).
     - **20% Iterate:** Run single-variable A/B experiments (`ame_experiments`) to beat the current baseline.
     - **10% Explore:** Test brand-new topics, newly updated website pages (via SHA-256 hash deltas), or fresh formats.
4. **Analytics & Learning UI in `/admin`:**
   - Display Top Performing Posts, Reach & Engagement Trends by platform, Active A/B Experiments, and "Why the Engine Planned Your Next Posts" (live `ame_learning_insights` feed).
5. **Phase 7 Exit Gate:** Verify metrics ingestion populates `ame_post_performance`, winner scoring generates real `ame_learning_insights`, and regenerating the next calendar batch visibly shifts weights toward top-performing patterns.

---

# FINAL DELIVERY CHECKLIST
Before declaring the project complete, verify and present:
- [ ] Admin Login & RBAC live and secured (`401` when unauthenticated)
- [ ] All 6 social/business profiles created, branded with uploaded media, and linked on the website
- [ ] Developer apps configured and OAuth tokens encrypted in DB
- [ ] Image & Short-Form Video pipeline passing 7D QA and archiving to Google Drive
- [ ] Rolling 30-day calendar & cron publisher live with Emergency Pause verified
- [ ] Performance analytics ingestion & 70/20/10 self-learning feedback loop wired into post generation
- [ ] Clear list of any remaining user-only actions (e.g., pending TikTok/LinkedIn/Meta/GBP platform reviews)
```

---

## Tip: Running Phase-by-Phase

If you prefer tight control over each milestone, paste the Master Prompt above and append:

> **"Start with Phase 0 only. Present your audit and confirm Chrome access, then wait for my go-ahead before starting Phase 1."**

Then, as each phase completes, reply simply:
- `"Approved — proceed to Phase 1."`
- `"Approved — proceed to Phase 2."`
- ...through Phase 7.
