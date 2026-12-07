# 01 — System Architecture & How It Was Built

This document explains how the **Autonomous Marketing Engine (AME)** and multi-platform social media integration were engineered inside **LockInExchange / Babbal Exchange**, and how the exact same architecture can be replicated on any modern web application.

---

## 1. Architectural Overview

The system is built as a **zero-SaaS-bloat, database-backed, server-side marketing operating system** embedded directly inside the website's Admin Portal (`/admin`).

```mermaid
flowchart TD
    subgraph Frontend["Admin Control Plane (/admin)"]
        Auth["Admin Login (HMAC-SHA256 HttpOnly Cookie)"]
        UI["Marketing Engine Dashboard (AdminMarketingEngine.tsx)"]
    end

    subgraph Backend["Next.js Server API Layer (/api)"]
        AuthAPI["/api/admin/auth"]
        AmeAPI["/api/admin/ame & /creative"]
        OAuthAPI["/api/social/{meta,youtube,tiktok,linkedin,gbp}/*"]
        DriveAPI["/api/admin/ame/drive/*"]
        WebhookAPI["/api/webhooks/meta"]
        CronAPI["/api/cron/social-publish"]
    end

    subgraph CoreLibs["Core Domain Engines (src/lib)"]
        Brand["brand-intelligence.ts (Brand Guidelines & Claims)"]
        Strat["strategist.ts (Site Crawler & 30-Day Planner)"]
        Creative["creative-templates.ts + gemini.ts + media-providers.ts"]
        QA["quality-safety.ts (7D QA & Policy Guardrails)"]
        SocialMgr["social/manager.ts + meta.ts + posts-store.ts"]
        Vault["social/connections-store.ts (AES-256-GCM Token Vault)"]
    end

    subgraph Data["Supabase Postgres (RLS Service-Role Only)"]
        DB1["social_connections & meta_webhook_events"]
        DB2["ame_settings & ame_brand_knowledge & ame_topics"]
        DB3["ame_content_calendar & ame_campaigns"]
        DB4["ame_drive_assets & ame_post_performance"]
        DB5["ame_experiments & ame_learning_insights"]
    end

    subgraph External["Official Platform APIs & Media Workers"]
        Meta["Meta Graph API v21.0 (FB Page + IG Business + Reels)"]
        YT["YouTube Data API v3 (Channel + Shorts)"]
        TT["TikTok Content Posting API"]
        LI["LinkedIn REST / ugcPosts API"]
        GBP["Google Business Profile API"]
        GDrive["Google Drive API (Long-Term Asset Vault)"]
        VPS["Optional Self-Hosted VPS (FFmpeg + n8n + Postiz)"]
    end

    Frontend --> Backend
    Backend --> CoreLibs
    CoreLibs --> Data
    Backend --> External
```

---

## 2. Core Subsystems Implemented in This Codebase

### 2.1 Admin Authentication & RBAC Gate
- **Files:** `src/lib/auth/admin-session.ts`, `src/lib/auth/rbac.ts`, `src/app/api/admin/auth/route.ts`, `src/app/admin/page.tsx`
- **How it works:**
  - Issues signed `HttpOnly`, `Secure`, `SameSite=Lax` session cookies (`babbal_admin_session`) using HMAC-SHA256 (`ADMIN_SESSION_SECRET`) with a 12-hour TTL and timing-safe signature verification (`crypto.timingSafeEqual`).
  - Every `/api/admin/*`, `/api/social/*/connect`, and manual `/api/cron/social-publish` endpoint calls `getServerAdminSession()` and returns `401 Unauthorized` if unauthenticated.
- **Replicating on a website without an Admin Login:**
  - If a target website lacks an admin login, scaffold `/admin/login` + `/admin` + `/api/admin/auth` backed by either database user credentials (bcrypt/Argon2 password hash or Supabase Auth) or an encrypted `ADMIN_EMAIL` / `ADMIN_PASSWORD_HASH` bootstrap with RBAC roles (`super_admin`, `marketing_manager`, `reviewer`).

### 2.2 Encrypted OAuth Token Vault & Official Platform Connectors
- **Files:** `src/lib/social/connections-store.ts`, `src/lib/social/meta.ts`, `src/lib/social/manager.ts`, `src/lib/social/posts-store.ts`, `src/app/api/social/*/connect` & `callback`
- **How it works:**
  - All OAuth access/refresh tokens are encrypted server-side using **AES-256-GCM** (`SOCIAL_TOKEN_ENCRYPTION_KEY`) before being persisted in `public.social_connections`.
  - Row Level Security (RLS) is enabled on `social_connections` with **zero public policies**—tokens are readable exclusively via `SUPABASE_SERVICE_ROLE_KEY` on the server.
  - Each platform has a dedicated `/connect` (initiates OAuth with CSRF `state` validation) and `/callback` (exchanges code for long-lived token, fetches Page/Channel/Org ID, encrypts, and stores).
  - **Meta Webhooks** (`/api/webhooks/meta`) verify `X-Hub-Signature-256` HMAC signatures and log live Page/Instagram events into `meta_webhook_events`.
  - **Google Business Profile (GBP) Extension:** Uses the same Google OAuth 2.0 client (with `https://www.googleapis.com/auth/business.manage` scope) stored in `social_connections` under `platform = 'google_business'`, publishing Local Posts (updates, offers, events) and pulling Location Insights.

### 2.3 Website Mapping & Brand Intelligence Engine
- **Files:** `src/lib/ame/brand-intelligence.ts`, `src/lib/ame/strategist.ts`
- **How it works:**
  - **Brand Design System (`BrandDesignSystem`):** Encodes exact brand colors (hex codes), display & body fonts, logo asset paths, brand personality traits, **approved claims**, and **restricted/forbidden claims**.
  - **Website Knowledge Crawler (`buildPublicWebsiteSnapshots`):** Indexes all public pages (excluding `/admin`, `/api`, `/profile`, and private routes), computes deterministic SHA-256 content hashes to detect site changes, and stores structured knowledge in `ame_brand_knowledge`.
  - **SEO / AEO / GEO Topic Engine (`ame_topics`):** Maps site pages to keyword clusters, Answer Engine Optimization (AEO) questions, and local/geo entities so every social post links back to a high-intent landing page with full UTM parameters (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`).

### 2.4 Hybrid Brand-Locked Image & Video Creation Engine
- **Files:** `src/lib/ame/creative-templates.ts`, `src/lib/ame/media-providers.ts`, `src/lib/ame/gemini.ts`, `src/lib/ame/google-drive.ts`, `src/app/api/admin/ame/creative/route.ts`
- **How it works:**
  - **Tier 1 — Deterministic Brand & Motion Studio (\$0/asset):** Renders pixel-accurate SVG/PNG and animated motion graphics across **12 platform placements** (`1:1`, `4:5`, `9:16`, `16:9`, `1.91:1`) with platform-specific safe zones (avoiding Reels/TikTok/Shorts UI overlays) and 5 reusable templates (`editorial_card`, `aeo_qa_card`, `giveaway_spotlight`, `infographic_steps`, `event_announcement`).
  - **Tier 2 — AI Visual & Copy Engine (Gemini):** Generates photorealistic backgrounds and platform-tailored copy via `GEMINI_API_KEY` while keeping brand logos and typography deterministically overlaid (preventing garbled AI text).
  - **Tier 3 — Short-Form Video (Reels, Shorts, TikTok):**
    - *Zero-SaaS Option:* Self-hosted FFmpeg VPS worker (`infra/ame-vps/docker-compose.yml`) renders 1080×1920 H.264 vertical MP4s from branded slide frames + voiceover + burned-in subtitles.
    - *Cloud AI Option:* `fal.ai` (`kling-video-v2` + `kokoro-tts`) gated behind `monthly_ai_budget_usd`.
  - **7-Dimension Creative Quality Gate (`evaluateCreativeQuality7D`) + Safety Guard (`quality-safety.ts`):** Scores every asset on Visual Quality, Brand Consistency, Message Clarity, Platform Suitability, Technical Quality, Accessibility, and Campaign Relevance, while blocking restricted claims, PII leaks, and duplicate copy.
  - **Google Drive Asset Registry (`ame_drive_assets`):** Automatically organizes and archives every generated image, video, and brief in structured Drive folders with SHA-256 checksums and approval states.

### 2.5 Rolling 30-Day Calendar & Complete 4-Job CRON Orchestration
- **Files:** `src/lib/ame/strategist.ts`, `src/lib/ame/provider.ts`, `src/app/api/cron/*`, `.github/workflows/ame-cron.yml`, `vercel.json`
- **How it works:**
  - Generates a rolling 30-day multi-platform schedule governed by `weekly_frequency`, `pillar_allocation`, `posting_windows` (timezone-aware), and `ame_platform_capabilities`.
  - Uses a **17-state lifecycle** (`IDEA` → `PLANNED` → `GENERATING` → `GENERATED` → `VALIDATING` → `READY` → `SCHEDULED` → `PUBLISHING` → `PUBLISHED` / `FAILED` / `RETRY_PENDING` / `ACCOUNT_REAUTH_REQUIRED` / `CANCELLED` / `ARCHIVED`) with unique `idempotency_key` protection so posts are never double-published.
  - **4 Dedicated CRON Endpoints** (all secured by `Authorization: Bearer $CRON_SECRET` + Admin session override):
    1. `/api/cron/social-publish` (**Every 15–30 min**) — publishes due `SCHEDULED` items when `autonomous_enabled && !emergency_paused`, with retry backoff.
    2. `/api/cron/social-analytics` (**Every 6 hours**) — pulls `24h / 72h / 7d / 28d` post reach & engagement metrics and updates `ame_learning_insights`.
    3. `/api/cron/ame-replenish` (**Daily**) — detects website updates (SHA-256 hashes) and tops up the rolling 30-day queue using the 70/20/10 feedback loop.
    4. `/api/cron/social-token-health` (**Daily**) — proactively refreshes expiring OAuth tokens and alerts `/admin` if re-authentication is needed.
  - **Scheduler Hosting (Fixing the Vercel Hobby 1×/day Limit):** Instead of relying solely on Vercel Hobby's 1×/day `vercel.json` cron, the blueprint ships `.github/workflows/ame-cron.yml` (free GitHub Actions cron calling all 4 endpoints with `secrets.APP_URL` and `secrets.CRON_SECRET`), with drop-in compatibility for Vercel Pro Cron or self-hosted VPS `crontab` / n8n, plus a live **Cron Health & Heartbeat** panel in `/admin`.

### 2.6 Closed-Loop Performance Analytics & Self-Learning Memory
- **Files:** `supabase/migrations/0011_ame_creative_drive_learning.sql`, `src/lib/ame/store.ts`
- **Database Tables:**
  - `ame_post_performance`: Captures snapshots at `24h`, `72h`, `7d`, and `28d` windows (`impressions`, `reach`, `views`, `likes`, `comments`, `shares`, `saves`, `link_clicks`, `website_sessions`, `attributed_conversions`).
  - `ame_experiments`: Structured A/B tests (`hypothesis`, `variant_a`, `variant_b`, `primary_kpi`, `min_sample_size`, `decision`).
  - `ame_learning_insights`: Persistent memory of proven patterns (`category`, `platform`, `finding`, `evidence_summary`, `confidence`, `applied_to_strategy`) fed back into the next calendar generation cycle.

---

## 3. Database Schema Summary

All tables live in PostgreSQL (Supabase) with RLS enabled and server-only access:

| Migration / Group | Tables | Purpose |
|---|---|---|
| Social OAuth & Webhooks | `social_connections`, `meta_webhook_events` | Encrypted platform tokens, scopes, expiry, and verified webhook logs. |
| AME Foundation | `ame_settings`, `ame_brand_knowledge`, `ame_topics`, `ame_platform_capabilities`, `ame_content_calendar`, `ame_agent_logs` | Global controls, Emergency Pause, site knowledge hashes, capability matrix, 17-state calendar, audit logs. |
| Creative, Drive & Learning | `ame_campaigns`, `ame_drive_assets`, `ame_post_performance`, `ame_experiments`, `ame_learning_insights` | Campaigns, Drive asset index, 24h/72h/7d/28d metrics, A/B tests, and self-learning memory. |

---

## 4. Infrastructure & Cost Profile

| Component | Recommended Hosting | Monthly Cost |
|---|---|---|
| Website + Admin Portal + AME APIs | Vercel (Hobby/Pro) + Supabase (Free/Pro) | \$0 – \$45/mo |
| Official Social APIs (Meta, YouTube, TikTok, LinkedIn, GBP) | Direct Official APIs | \$0/mo |
| Deterministic Brand Image Studio | Serverless SVG/PNG renderer | \$0/mo |
| Optional AI Copy & Image Generation | Gemini API (budget-capped) | \$0 – \$15/mo |
| Optional Video Rendering & n8n/Postiz | Existing Linux VPS (4 vCPU, 4–8 GB RAM, Docker) | \$0 extra SaaS (\$6–\$12/mo VPS) |

---

## 5. Battle-Tested Lessons from `babbalexchange.com` Production

These real-world engineering details from `babbalexchange.com` are baked directly into [`MASTER-PROMPT.md`](./MASTER-PROMPT.md) so future deployments avoid every pitfall:

1. **Meta Business Portfolio Visibility:** Including `business_management` in `META_OAUTH_SCOPES` and `auth_type=rerequest` in the OAuth URL ensures Facebook Pages and linked Instagram Business accounts inside Meta Business Portfolios are returned reliably.
2. **SVG → PNG Rasterization for Social APIs:** Deterministic SVG templates render at \$0 cost, but Meta Graph API requires public HTTPS `PNG`/`JPEG` (or `MP4` for Reels)—never raw `.svg`. Rasterizing SVG to PNG before publishing prevents container errors.
3. **10-Folder Google Drive Vault & Refresh Token Envelope:** Reusing one Google Cloud OAuth Client across YouTube, GBP, and Drive, storing `{ access_token, refresh_token }` inside the encrypted token payload for silent refresh, and auto-bootstrapping `01_BRAND_ASSETS` through `10_ARCHIVE` with `<BRAND>_<CAMPAIGN>_<PLATFORM>_<FORMAT>_V01_<YYYYMMDD>_<STATUS>.<ext>` naming keeps every asset audit-ready.
4. **PII Regex Hygiene in Autonomous QA:** Stripping URLs and ISO dates (`YYYY-MM-DD`) before running phone-number PII regex checks prevents false-positive QA rejections on valid UTM links and event announcements.
5. **Day-1 Graceful Publishing Fallbacks:** Supporting LinkedIn `w_member_social` immediately while `w_organization_social` awaits Community Management API review—and TikTok Draft/Inbox uploads while Content Posting API audit is pending—keeps the pipeline active from Day 1 without blocking launch.
6. **Direct Official + Optional Self-Hosted VPS Provider Pattern:** Abstracting publishing behind a provider interface (`DirectOfficialProvider` vs. `PostizProvider`) lets any site start at \$0 on Vercel + Supabase and scale seamlessly to multi-slot hourly cron + FFmpeg vertical video rendering on a small Linux VPS (`infra/ame-vps/docker-compose.yml`).
