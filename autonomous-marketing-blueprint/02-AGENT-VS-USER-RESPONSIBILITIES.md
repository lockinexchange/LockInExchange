# 02 — Agent vs. User Responsibilities (Division of Labor)

Deploying a full Autonomous Marketing Engine involves both **engineering/browser automation** (which the AI Agent handles end-to-end) and **identity, legal, anti-bot, and billing gates** (which only the human owner can authorize).

This matrix defines the exact handoff boundaries so neither side wastes time or gets blocked unexpectedly.

---

## 1. Master Responsibility Matrix

| Phase | What the AI Agent Does Autonomously | What the User Must Do (Human-in-the-Loop) |
|---|---|---|
| **Phase 0: Discovery & Permissions** | Audits the website codebase, routes, tech stack, database, and existing auth. Checks whether Chrome browser automation access is available; if not, explicitly asks the user for permission/setup before touching browser workflows. | Grants workspace & Chrome browser access (or confirms the Chrome profile to use). Supplies business email, brand name, domain URL, and any existing brand assets/logos. |
| **Phase 1: Admin Portal & Security** | Creates `/admin` login & RBAC session system (if missing), database migrations, RLS policies, AES-256-GCM encryption helpers, and `.env.example` template. | Generates and pastes production secrets (`ADMIN_SESSION_SECRET`, `SOCIAL_TOKEN_ENCRYPTION_KEY`, `CRON_SECRET`, DB keys) into hosting environment variables (e.g., Vercel / `.env.local`). |
| **Phase 2: Brand & Website Mapping** | Crawls public pages, extracts brand colors, typography, logo marks, value propositions, approved/restricted claims, and SEO/AEO/GEO topics. Generates ready-to-upload **profile pictures, cover banners, channel art, and link-in-bio assets** for every platform. | Reviews and approves the generated Brand Guidelines summary, restricted claims list, and profile/cover media kit before anything is published publicly. |
| **Phase 3: Social & GBP Account Creation (Chrome)** | Navigates in Chrome to create & configure **Facebook Page**, **Instagram Business**, **TikTok Business**, **YouTube Channel**, **LinkedIn Company Page**, and **Google Business Profile**. Fills all bios, categories, URLs, handles, CTAs, and uploads profile/cover pictures. | **Must complete directly in the visible browser:**<br>• Sign into base personal/business Google, Meta, LinkedIn, or TikTok accounts<br>• Solve any **CAPTCHAs / human verification challenges**<br>• Complete **SMS / Email / Authenticator 2FA codes**<br>• Complete **Google Business Profile verification** (video/postcard/phone)<br>• Confirm terms of service & business legal details |
| **Phase 4: Developer Apps & Backend OAuth** | Navigates developer portals (Meta for Developers, Google Cloud Console, LinkedIn Developers, TikTok for Developers) to configure redirect URIs, scopes, webhooks, and privacy/data-deletion URLs. Builds all `/api/social/*/connect`, `/callback`, and webhook routes. | Approves developer account registration (phone/ID/business verification), clicks final OAuth **Authorize / Allow** consent prompts in Chrome, submits official **App Review** packages (Meta Business Verification, TikTok Content Posting audit, LinkedIn Community Management API, GBP API access), and saves Client Secrets into production env vars. |
| **Phase 5: Creative, Video & Drive Studio** | Builds deterministic SVG/PNG templates across all 12+ placements, integrates Gemini/fal.ai/FFmpeg video workers, implements 7D QA + safety checks, and wires Google Drive asset vault folders. | Decides AI budget cap (`monthly_ai_budget_usd`), supplies optional `GEMINI_API_KEY` / `FAL_KEY` or VPS SSH access (if deploying self-hosted FFmpeg/Postiz), and signs off on initial sample creatives. |
| **Phase 6: Content Calendar & Auto-Scheduler** | Builds the 30-day rolling planner, platform format validator, UTM tracker, all 4 secured CRON endpoints (`social-publish`, `ame-replenish`, `social-token-health`, `social-analytics`), `.github/workflows/ame-cron.yml` scheduler, Cron Health Monitor, and Admin Dashboard controls (including 1-click **Emergency Pause**). | Adds `APP_URL` and `CRON_SECRET` to GitHub Actions Secrets (or Vercel Pro / VPS crontab), approves initial posting cadence (`weekly_frequency`) & timezone, and flips `autonomous_enabled = true` after verifying the first test posts and cron heartbeats. |
| **Phase 7: Performance Analytics & Learning Loop** | Builds the metrics ingestion job (`24h / 72h / 7d / 28d` reach, impressions, engagement, saves, shares, clicks, GA4 sessions), winner/loser scoring engine, A/B experiment tracker, and feeds top-performing patterns automatically into future post generation. | Reviews monthly performance reports, validates major strategic pivots, and responds to high-value human comments/DMs/leads. |

---

## 2. Non-Negotiable Human Checkpoints

To remain 100% compliant with platform Terms of Service and security best practices, the AI Agent will **always pause and hand control to the user** for:

1. **CAPTCHAs & Anti-Bot Gates:** The agent never bypasses or solves CAPTCHAs. You complete them directly in Chrome.
2. **Phone / SMS / Email OTP & 2FA:** Platform signups and developer portals require real human phone/email verification.
3. **Platform App Reviews & Business Verification:**
   - **Meta:** Live mode + Advanced Access (`pages_manage_posts`, `instagram_content_publish`, `instagram_manage_insights`).
   - **TikTok:** Content Posting API audit for public Direct Post (until approved, posts land as drafts/inbox).
   - **LinkedIn:** Community Management API approval for Company Page (`w_organization_social`) posting (member posting works immediately).
   - **Google Business Profile:** GBP API quota approval + physical/service-area business verification.
4. **Secret Management:** API Client Secrets, Service Role keys, and Encryption keys are never committed to Git; the user places them in `.env.local` and the production host's secret manager.

---

## 3. Pre-Flight Checklist for the User (Before Running the Master Prompt)

Prepare these items in advance to make execution smooth and fast:

- [ ] **Website repository** open in your IDE + live/staging domain URL (HTTPS required for OAuth callbacks and Meta/TikTok webhooks).
- [ ] **Dedicated Brand Email** (e.g., `marketing@yourdomain.com` or a clean Google Workspace / Gmail account).
- [ ] **Phone Number** able to receive SMS verification codes for Meta, TikTok, YouTube, LinkedIn, and Google.
- [ ] **Master Brand Logo** (transparent SVG or high-res 1024×1024 PNG) + any brand color/font preferences (if not already in the website CSS).
- [ ] **Google Chrome** open and signed into your primary business Google account, with permission granted for the agent to control the browser when prompted.
- [ ] **Legal Pages Live on Website:** `/privacy` (Privacy Policy), `/terms` (Terms of Service), and `/data-deletion` (required by Meta & TikTok app review). *The agent can scaffold these if missing.*
