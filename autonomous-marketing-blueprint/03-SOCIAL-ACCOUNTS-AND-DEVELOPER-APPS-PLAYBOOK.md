# 03 — Social Accounts, Profile Branding & Developer Apps Playbook

This playbook details every profile requirement, exact media dimension, and developer app configuration needed to take a website from **zero social presence** to **fully branded, API-connected, auto-publishing channels**.

---

## 1. Chrome Access & Permission Protocol

Before starting browser actions, the AI Agent must follow this protocol:
1. Check whether Chrome browser automation access is available and active.
2. **If Chrome access is NOT granted or not active**, stop and explicitly ask the user:
   - *"Please grant Chrome browser access (and confirm which Chrome profile is logged into your business Google/Meta accounts) so I can create and brand your social accounts and configure your developer apps."*
3. Whenever a login screen, 2FA prompt, SMS code, or CAPTCHA appears, **pause immediately** and ask the user to complete that step in the visible Chrome window, then resume in the same tab.

---

## 2. Standard Profile Completion & Media Kit Spec

Before opening Chrome to create accounts, the agent generates a complete, brand-locked **Social Profile Media Kit** (saved in `public/brand/social-kit/` and archived to Google Drive) using the website's exact logo, color palette, and typography:

| Platform | Profile Picture / Avatar | Cover Banner / Channel Art | Required Profile Fields to Complete |
|---|---|---|---|
| **Facebook Page** | `1080 × 1080 px` (1:1, safe circle center 72%) | `820 × 312 px` (desktop) / safe zone `640 × 312 px` (mobile) | Page Name, `@handle`, Category, Bio (≤101 chars), Full About description, Website URL, Business Email, Location/Service Area, Action Button (e.g., *Visit Website* / *Learn More*), Pinned Welcome Post. |
| **Instagram Business** | `1080 × 1080 px` (1:1 circle crop) | N/A — generate 4–5 **Story Highlight Covers** (`1080 × 1920 px`, centered icon) | Switch to **Professional → Business Account**, `@handle`, Display Name (with primary keyword), Category, 150-char value-prop Bio + CTA + Website link, Business Contact Email, **Link directly to Facebook Page** (mandatory for Meta Graph API). |
| **TikTok Business** | `1080 × 1080 px` (1:1 circle crop) | N/A | Switch to **Business Account**, `@handle`, Display Name, Category, 80-char punchy Bio, Website link (eligible on Business accounts), Business Email. |
| **YouTube Channel** | `800 × 800 px` (1:1 circle crop) | `2560 × 1440 px` (text/logo strictly inside center safe area `1546 × 423 px`) + Video Watermark `150 × 150 px` | Channel Name, `@handle`, Channel Description (SEO/AEO-rich + links), Website & Social Links, Contact Email, Default Upload tags/description, Feature Eligibility (Intermediate/Advanced via phone verification for Shorts/custom thumbnails). |
| **LinkedIn Company Page** | `400 × 400 px` (or `1080 × 1080 px` 1:1) | `1128 × 191 px` (leave left 25% clear for overlapping logo) | Organization Name, Public URL slug, Website, Industry, Organization Size & Type, 120-char Tagline, Full Overview (2,000 chars max, keyword-rich), Specialties (up to 20), Location, Custom CTA Button (*Visit website*). |
| **Google Business Profile (GBP)** | `720 × 720 px` (1:1 Logo) | `1024 × 576 px` (16:9 Cover Photo) + 3–5 Brand/Product Showcase Photos (`1200 × 900 px`) | Business Name, Primary & Secondary Categories, Service Area or Physical Address, Hours, Website URL, Phone/Contact, 750-char Business Description, Services/Products catalog, Initial Q&A seed, Verification completion. |

### Profile Quality Standard ("Good-Looking & Consistent")
- **Unified Handle:** Use the exact same `@handle` across Facebook, Instagram, TikTok, YouTube, and LinkedIn wherever available.
- **Visual Cohesion:** Same logo mark on a clean high-contrast background for all avatars; cohesive banner style with headline + value proposition + domain URL inside each platform's mobile-safe zone.
- **Cross-Linking:** Link the website footer and JSON-LD `sameAs` schema to all 6 profiles, and link each profile back to the website with clean URLs.

---

## 3. Developer App Creation & Backend OAuth Wiring

After all profiles exist and are polished, create the official developer apps and connect them to your website's backend.

### 3.1 Meta Developer App (Facebook Page + Instagram Business + Reels)
- **Portal:** `https://developers.facebook.com/apps/`
- **App Type:** Business
- **Products to Add:** Facebook Login for Business, Instagram Graph API, Webhooks.
- **OAuth Redirect URI:** `https://<YOUR_DOMAIN>/api/social/meta/callback`
- **Webhook Endpoint:** `https://<YOUR_DOMAIN>/api/webhooks/meta` (verify token: `META_WEBHOOK_VERIFY_TOKEN`, subscribe to `feed`, `comments`, `mentions`).
- **Required Scopes:**
  - `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`
  - `instagram_basic`, `instagram_content_publish`, `instagram_manage_insights`
- **Env Vars:** `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN`
- **Publishing Notes:** Instagram Graph API requires publicly accessible HTTPS image/video URLs (no raw text-only posts). Reels use `media_type=REELS` container creation → status poll → `media_publish`.

### 3.2 Google Cloud Project (YouTube Data API v3 + Google Business Profile API + Google Drive Asset Vault)
- **Portal:** `https://console.cloud.google.com/`
- **APIs to Enable:**
  1. `YouTube Data API v3`
  2. `Google Drive API`
  3. `My Business Account Management API` & `My Business Business Information API` & `Business Profile Performance API`
- **OAuth Consent Screen:** External (or Internal for Workspace), add authorized domain `<YOUR_DOMAIN>`, add test users while in Testing mode.
- **OAuth Redirect URIs:**
  - `https://<YOUR_DOMAIN>/api/social/youtube/callback`
  - `https://<YOUR_DOMAIN>/api/social/gbp/callback`
  - `https://<YOUR_DOMAIN>/api/admin/ame/drive/callback`
- **Required Scopes:**
  - YouTube: `https://www.googleapis.com/auth/youtube.upload`, `https://www.googleapis.com/auth/youtube.readonly`, `https://www.googleapis.com/auth/yt-analytics.readonly`
  - Google Business Profile: `https://www.googleapis.com/auth/business.manage`
  - Google Drive: `https://www.googleapis.com/auth/drive.file`
- **Env Vars:** `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `GBP_CLIENT_ID`, `GBP_CLIENT_SECRET` (can share the same Google OAuth client), `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`.
- **Publishing Notes:** YouTube Shorts are vertical (`9:16`), ≤60s (or up to 3m) MP4s uploaded via resumable upload with `#Shorts` in title/description.

### 3.3 TikTok Developer App (TikTok Content Posting API)
- **Portal:** `https://developers.tiktok.com/`
- **Products to Add:** Login Kit, Content Posting API.
- **OAuth Redirect URI:** `https://<YOUR_DOMAIN>/api/social/tiktok/callback`
- **Required Scopes:** `user.info.basic`, `video.publish`, `video.upload`, `video.list` (for metrics).
- **Env Vars:** `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`
- **Publishing Notes:** Sandbox/unaudited apps publish to the creator's TikTok inbox (drafts) or private mode until TikTok approves the Content Posting API audit; once approved, Direct Post publishes publicly.

### 3.4 LinkedIn Developer App (LinkedIn Company Page & Member Publishing)
- **Portal:** `https://www.linkedin.com/developers/apps`
- **Products to Add:** *Share on LinkedIn*, *Sign In with LinkedIn using OpenID Connect*, and request *Community Management API* (for Organization/Company Page posting & analytics).
- **OAuth Redirect URI:** `https://<YOUR_DOMAIN>/api/social/linkedin/callback`
- **Required Scopes:** `openid`, `profile`, `w_member_social` (immediate), plus `w_organization_social`, `r_organization_social` (after Community Management API approval).
- **Env Vars:** `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`

---

## 4. Connection Verification Checklist

After wiring each app, open `https://<YOUR_DOMAIN>/admin` → **Marketing Engine (AME) → Connected Accounts** and verify:
- [ ] All tokens saved encrypted in `public.social_connections` (`connection_status = 'connected'`).
- [ ] Token expiry timestamps recorded and refresh-token rotation tested (especially Google/YouTube/GBP 1-hour access tokens and Meta 60-day long-lived tokens).
- [ ] One dry-run / test post verified per connected channel before enabling `autonomous_enabled = true`.
