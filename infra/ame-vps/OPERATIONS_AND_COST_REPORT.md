# Babbal AME — Honest Infrastructure, Cost & Operations Report

## 1. Self-Hosted vs. External APIs & Monthly Cost Breakdown

| Component | Hosting | Cost | Status |
|---|---|---|---|
| **Babbal Exchange Web + AME Core + Admin UI** | Vercel Hobby + Supabase Free/Pro | **\$0/mo** (current tiers) | **Production-Ready & Live** |
| **Deterministic SVG Branded Creative Engine** | Vercel Serverless (`/api/admin/ame/creative`) | **\$0/mo** | **Production-Ready & Live** |
| **Meta Graph API (Facebook Page + Instagram Business)** | Official Meta API | **\$0/mo** | **Connected & Live** (`Babbal Exchange` & `@babbalexchange`) |
| **LinkedIn REST API (`ugcPosts`)** | Official LinkedIn API | **\$0/mo** | **Connected & Live** (Member publishing; Org posting requires Community Management API review) |
| **YouTube Data API v3 (Shorts Resumable Upload)** | Official Google Cloud API (`babbal-exchange`) | **\$0/mo** (10k quota units/day) | **OAuth Ready** (1-click Connect in `/admin`) |
| **TikTok Login Kit + Content Posting API** | Official TikTok API (`7715613952155256852`) | **\$0/mo** | **In TikTok App Review** (Production key activates upon approval) |
| **Self-Hosted n8n + Postiz + FFmpeg Video Worker** | User's existing Linux VPS (`infra/ame-vps/docker-compose.yml`) | **\$0 extra SaaS** (runs on existing VPS) | **Ready to Deploy** (awaiting VPS SSH/IP) |
| **Optional External LLM / Image API** | Configurable Adapter (`ai_mode`) | **\$0/mo** (OFF by default under `LOCAL_FIRST`) | Optional fallback only |

## 2. Minimum VPS Resource Requirements (When Deploying `infra/ame-vps/`)
- **Recommended VPS:** 4 vCPU, 4–8 GB RAM, 40 GB SSD (Ubuntu 22.04/24.04 + Docker + Caddy/Nginx TLS reverse proxy).
- **Resource Caps enforced in `docker-compose.yml`:** Postgres (`0.75 CPU / 512 MB`), Redis (`0.25 CPU / 300 MB`), n8n (`1.0 CPU / 1 GB`), Postiz (`1.0 CPU / 1 GB`) — total ceiling `~2.8 GB RAM`, leaving ample headroom so the core app is never starved.
- **No GPU required:** All routine visuals use deterministic SVG templates (`rsvg-convert` / browser SVG) and FFmpeg motion composition.

## 3. Backup & Recovery Runbook
- **Supabase Database:** Daily automated snapshots + `pg_dump` export of `ame_*` and `social_connections` tables.
- **VPS Volumes (`ame_pg_data`, `ame_n8n_data`, `ame_postiz_uploads`):** Nightly compressed `tar.gz` + `pg_dump` cron retained for 14 days off-host.
- **Emergency Pause:** One-click **Emergency Pause** inside `https://www.babbalexchange.com/admin` → **Marketing Engine (AME)** immediately halts all autonomous publishing cycles.
