# 04 — Brand Mapping, Image/Video Creation & Self-Learning Feedback Engine

This document specifies how the Autonomous Marketing Engine studies any website's brand and content map, produces brand-locked images and videos across every format (Feed, Carousels, Reels, Shorts, TikTok, LinkedIn, Google Business Profile), automates scheduling, and **continuously learns from past post reach and interaction** to decide what to create next.

---

## 1. Website Mapping & Brand Guidelines Extraction

Before generating a single graphic or caption, the engine builds a structured **Brand & Site Intelligence Graph** stored in `ame_brand_knowledge` and `ame_topics`:

1. **Public Route & Sitemap Crawl:**
   - Scans `sitemap.xml`, navigation menus, landing pages, product/service pages, FAQs, and blog/case-study pages.
   - Explicitly excludes private routes (`/admin`, `/api`, `/profile`, `/account`, `/checkout`).
   - Computes a **SHA-256 content hash** per page so whenever the website changes (new feature, new product, new event), the engine detects the delta and automatically queues launch/update posts.
2. **Design System Extraction (`BrandDesignSystem`):**
   - Extracts exact hex colors (primary, secondary, accent, surface, dark/light contrast pairs) from `globals.css` / Tailwind config.
   - Extracts display & body font families (`layout.tsx` / CSS variables).
   - Indexes official logo files (SVG symbol, horizontal light/dark lockups, high-res PNG).
   - Encodes brand voice, tone adjectives, **Approved Claims** (verified facts only), and **Restricted Claims** (prohibited terms, no fabricated metrics, no PII, legal compliance rules).
3. **SEO / AEO / GEO Topic Mapping:**
   - Maps every high-value landing page to:
     - **SEO Clusters** (search-intent keywords)
     - **AEO Questions** (direct Q&A explainers built for saves, shares, and AI search citations)
     - **GEO Entities** (city/region/local community angles for Google Business Profile & local reach)
   - Every generated post receives a tracked destination URL:
     `https://<DOMAIN>/<path>?utm_source=<platform>&utm_medium=social&utm_campaign=<slug>&utm_content=<calendar_item_id>`

---

## 2. Robust Image & Video Creation System

### 2.1 Three-Tier Hybrid Media Pipeline

| Tier | Engine | Use Case | Cost / Asset | Brand Safety |
|---|---|---|---|---|
| **Tier 1: Deterministic Brand Studio** | Brand-locked SVG/HTML → PNG/WebP renderer (`creative-templates.ts`) | Carousels, AEO Q&A cards, infographics, feature spotlights, announcements, GBP updates | **\$0.00** | **100% locked** (exact logo, hex colors, fonts, safe zones) |
| **Tier 2: AI Visual & Copy Studio** | Gemini (`gemini-2.5-flash` / Imagen) or equivalent | Photorealistic scenes, lifestyle backgrounds, localized visual storytelling | **~\$0.03** | **High** — AI generates clean background imagery; brand logo & crisp typography are overlaid deterministically |
| **Tier 3: Short-Form Video Engine (Reels, Shorts, TikTok)** | **A)** Self-Hosted FFmpeg Worker (VPS Docker) — animated branded slides + Ken Burns motion + TTS voiceover + burned-in captions<br>**B)** Cloud AI Video (`fal.ai` Kling/Veo + Kokoro TTS) gated by monthly budget cap | 9:16 vertical videos (15–45s), product walkthroughs, hook-driven explainers, testimonial clips | **\$0.00** (FFmpeg VPS) / **~\$0.25** (AI Video) | **High** — enforces top/bottom/right platform UI safe zones |

### 2.2 Platform Placement & Safe-Zone Registry (13 Placements)

| Placement ID | Platform | Ratio | Resolution | Safe Margins (Top / Bottom / Right) |
|---|---|---|---|---|
| `instagram_square` | Instagram | `1:1` | `1080 × 1080` | 8% / 8% / 8% |
| `instagram_portrait` | Instagram | `4:5` | `1080 × 1350` | 8% / 8% / 8% |
| `instagram_reel_story` | Instagram Reels / Stories | `9:16` | `1080 × 1920` | 14% / 22% / 15% |
| `facebook_square` | Facebook | `1:1` | `1080 × 1080` | 8% / 8% / 8% |
| `facebook_landscape` | Facebook Feed / Link | `1.91:1` | `1200 × 630` | 10% / 10% / 8% |
| `tiktok_vertical` | TikTok | `9:16` | `1080 × 1920` | 14% / 24% / 18% |
| `youtube_short` | YouTube Shorts | `9:16` | `1080 × 1920` | 14% / 24% / 16% |
| `youtube_thumbnail` | YouTube Long-Form | `16:9` | `1280 × 720` | 9% / 12% / 10% |
| `linkedin_square` | LinkedIn | `1:1` | `1200 × 1200` | 8% / 8% / 8% |
| `linkedin_portrait` | LinkedIn | `4:5` | `1080 × 1350` | 8% / 8% / 8% |
| `linkedin_landscape` | LinkedIn | `1.91:1` | `1200 × 627` | 10% / 10% / 8% |
| `gbp_update` | Google Business Profile | `4:3` | `1200 × 900` | 8% / 8% / 8% |
| `gbp_cover` | Google Business Profile | `16:9` | `1024 × 576` | 10% / 10% / 10% |

### 2.3 7-Dimension Automated QA & Safety Gate
Every generated creative and caption must pass automated checks before entering `READY` / `SCHEDULED`:
1. **Visual Quality** — resolution meets placement spec, no clipping/overflow.
2. **Brand Consistency** — official logo mark present, approved color tokens only.
3. **Message Clarity** — headline concise (12–90 chars) for mobile thumb-stop readability.
4. **Platform Suitability** — format matches platform capability (e.g., no text-only Instagram posts; 9:16 video required for Shorts/TikTok/Reels).
5. **Technical Quality** — valid public HTTPS URL, supported MIME type (`image/png`, `image/jpeg`, `video/mp4`), aspect ratio verified.
6. **Accessibility** — high contrast ratio (WCAG AA), readable font size, alt text / video subtitles included.
7. **Campaign & Policy Safety** — zero restricted claims, zero PII leaks, zero duplicate captions (idempotency & similarity check), UGC consent flag verified.

All approved assets are archived in **Google Drive** (`/AME-Assets/<Campaign>/<Platform>/<YYYY-MM>/`) and indexed in `ame_drive_assets` with SHA-256 checksums.

---

## 3. Content Calendar & Automated Publishing

- **Rolling 30-Day Planner:** Always maintains at least `min_queue_depth` (default: 10+) upcoming scheduled posts across all connected platforms.
- **Content Pillars:** Configurable percentage mix (e.g., 25% Education/AEO, 25% Proof/Stories, 20% Product Features, 15% Community/Local, 10% B2B/Partnerships, 5% Brand Campaigns).
- **Automated Cron (`/api/cron/social-publish`):**
  - Runs on schedule (hourly or daily via Vercel Cron / VPS Cron, authenticated with `CRON_SECRET`).
  - Checks `autonomous_enabled === true` AND `emergency_paused === false`.
  - Publishes due items via each platform's official API, updates status to `PUBLISHED` (with `external_post_id` and `published_at`), or marks `RETRY_PENDING` (with exponential backoff up to `max_regeneration_attempts`) / `ACCOUNT_REAUTH_REQUIRED` if a token expires.
  - **Emergency Pause:** One click in `/admin` immediately halts all scheduled publishing.

---

## 4. Closed-Loop Performance Analytics & Self-Learning Feedback Engine

This is what turns a static scheduler into a **compounding growth engine**: every new post is planned by analyzing what actually worked in previous posts.

```mermaid
flowchart LR
    P["1. Publish Post<br/>(with UTM + metadata:<br/>hook, pillar, template, time)"] --> M["2. Ingest Metrics<br/>(24h, 72h, 7d, 28d)<br/>via Official APIs + GA4"]
    M --> S["3. Score & Rank<br/>Composite Performance Score<br/>(Reach + Engagement + Clicks)"]
    S --> L["4. Extract Insights<br/>& Evaluate A/B Tests<br/>(ame_learning_insights)"]
    L --> G["5. Re-Weight Next Plan<br/>70% Proven Winners<br/>20% Iterative Variations<br/>10% Fresh Exploration"]
    G --> P
```

### 4.1 Automated Metrics Ingestion (`ame_post_performance`)
A scheduled analytics cron (`/api/cron/social-analytics`) pulls post-level performance at **24h, 72h, 7d, and 28d** after publication:
- **Meta (Facebook + Instagram + Reels):** `impressions`, `reach`, `likes`, `comments`, `shares`, `saves`, `plays` (Reels) via Graph API `/insights`.
- **YouTube (Shorts + Video):** `views`, `likes`, `comments`, `averageViewDuration`, `averageViewPercentage` via YouTube Analytics API.
- **TikTok:** `view_count`, `like_count`, `comment_count`, `share_count` via TikTok Video Query API.
- **LinkedIn:** `impressionCount`, `clickCount`, `likeCount`, `commentCount`, `shareCount` via LinkedIn Organizational Share Statistics API.
- **Google Business Profile:** `BUSINESS_IMPRESSIONS_*`, `WEBSITE_CLICKS`, `CALL_CLICKS` via Business Profile Performance API.
- **Website Attribution (GA4 / UTM):** Joins `utm_content=<calendar_item_id>` to capture real `website_sessions` and `attributed_conversions`.

### 4.2 Composite Performance Scoring Formula
Each post is normalized against the platform's rolling 30-day median so a LinkedIn post and a TikTok Short are judged fairly on their own channel:

- **Engagement Rate (ER):** `(likes + 2×comments + 3×shares + 3×saves) / max(reach, impressions, 1)`
- **Reach Velocity:** `reach / platform_30d_median_reach`
- **Traffic & Conversion Value:** `(link_clicks + 3×website_sessions + 10×attributed_conversions) / max(reach, 1)`
- **Composite Winner Score (0–100):** Weighted blend of Reach Velocity (35%), Weighted Engagement Rate (40%), and Website Traffic/Conversions (25%).

### 4.3 How Old Posts Drive Every New Post (The 70 / 20 / 10 Generation Rule)
Whenever the strategist generates the next batch of posts or refills the 30-day calendar, it queries `ame_post_performance` + `ame_learning_insights` from the last 30–60 days and extracts the top-performing attributes per platform:
- **Winning Hook Patterns** (e.g., contrarian question vs. step-by-step vs. local spotlight)
- **Winning Content Pillars & Topics**
- **Winning Formats & Templates** (e.g., 4:5 Carousel vs. 9:16 Reel vs. AEO Q&A card)
- **Winning Posting Days & Time Windows**

It then applies an **Explore–Exploit Allocation** to every new calendar cycle:
- **70% Exploit (Double Down on Winners):** Automatically creates fresh variations using the top-scoring hooks, templates, pillars, and posting times for each platform—never duplicating old posts, always remixing winning structures with new site topics/angles.
- **20% Iterate (Controlled A/B Experiments):** Logs structured tests in `ame_experiments` (changing *one* variable at a time: e.g., Hook A vs. Hook B, or Reel vs. Carousel on the same topic) to continuously raise the baseline.
- **10% Explore (New Bets):** Tests brand-new angles, seasonal trends, or newly added website pages so the algorithm never stagnates.

Every cycle writes human-readable findings into `ame_learning_insights` (e.g., *"Instagram 4:5 AEO Q&A carousels posted at 18:30 achieved 2.4× higher saves and 1.8× higher reach than 1:1 single images over 14 posts — confidence: high"*) and displays them in the `/admin` dashboard so the owner always knows *why* the engine chose the next posts.
