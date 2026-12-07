# Autonomous Social Media & Marketing Engine (AME) — Universal Blueprint

This folder contains the complete project documentation, operational playbooks, responsibility matrix, and **Phased Master Prompt** derived from the production implementation inside **LockInExchange / Babbal Exchange**.

Use this blueprint to deploy a full-stack, self-optimizing **Autonomous Marketing Engine**—covering **Admin Portal**, **Facebook Page**, **Instagram Business (Feed & Reels)**, **YouTube (Channel & Shorts)**, **TikTok**, **LinkedIn Company Page**, **Google Business Profile**, **Brand-Locked Image & Video Generation**, **Rolling 30-Day Content Scheduling**, and a **Closed-Loop Performance Learning Engine**—on **any website**.

---

## Folder Contents

| Document | Purpose |
|---|---|
| [`01-SYSTEM-ARCHITECTURE-AND-HOW-IT-WORKS.md`](./01-SYSTEM-ARCHITECTURE-AND-HOW-IT-WORKS.md) | Complete technical documentation of how the system was built in this repository (database schema, HMAC Admin Auth, AES-256-GCM OAuth token vault, API routes, cron publisher, creative engine, and cost profile). |
| [`02-AGENT-VS-USER-RESPONSIBILITIES.md`](./02-AGENT-VS-USER-RESPONSIBILITIES.md) | Clear split between what the AI Agent automates vs. what the human owner must complete (2FA, CAPTCHAs, business verification, app reviews, billing/DNS, and final brand approvals). |
| [`03-SOCIAL-ACCOUNTS-AND-DEVELOPER-APPS-PLAYBOOK.md`](./03-SOCIAL-ACCOUNTS-AND-DEVELOPER-APPS-PLAYBOOK.md) | Step-by-step guide to creating and branding all 6 social/business profiles via Chrome, exact profile/cover media specifications, and creating + connecting each platform's Developer App and OAuth credentials. |
| [`04-CREATIVE-VIDEO-AND-FEEDBACK-ENGINE.md`](./04-CREATIVE-VIDEO-AND-FEEDBACK-ENGINE.md) | Deep dive into Website Brand Mapping, Deterministic + AI Image & Video production (Reels, Shorts, TikTok, Feed), 7-Dimension QA Safety Gates, Google Drive Asset Vault, and the **Analytics-Driven Self-Learning Loop**. |
| [`MASTER-PROMPT.md`](./MASTER-PROMPT.md) | Ready-to-use, copy-paste **Phased Master Prompt (Phases 0–7)** designed to execute this entire system from scratch on any website—including creating an Admin login if none exists, requesting Chrome access, creating & branding social accounts, connecting developer apps, and launching the self-learning engine. |

---

## High-Level System Flow

```mermaid
flowchart LR
    A["Phase 0-1: Website Audit & Admin Auth"] --> B["Phase 2: Brand & Media Kit Extraction"]
    B --> C["Phase 3: Social Profiles & GBP Setup (Chrome)"]
    C --> D["Phase 4: Developer Apps & Backend OAuth"]
    D --> E["Phase 5: Image, Video & QA Studio"]
    E --> F["Phase 6: 30-Day Calendar & Auto-Scheduler"]
    F --> G["Phase 7: Reach & Engagement Feedback Loop"]
    G -->|"Top-performing hooks, formats & times"| F
```

---

## Quick Start for Any New Website

1. **Review [`02-AGENT-VS-USER-RESPONSIBILITIES.md`](./02-AGENT-VS-USER-RESPONSIBILITIES.md)** so you have your business email, phone number for 2FA, brand logo files, and Chrome profile signed into your Google/business accounts ready.
2. **Open [`MASTER-PROMPT.md`](./MASTER-PROMPT.md)**, fill in the short `[PROJECT_CONTEXT]` block at the top (website URL, repo path, target audience, geo focus, and Chrome permission preference).
3. **Execute Phase-by-Phase** with your AI agent. Each phase ends with a verification gate so nothing is skipped or broken before moving to the next phase.
