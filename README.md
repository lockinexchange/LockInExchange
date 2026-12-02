# LOCK IN EXCHANGE (`lockinexchange.com`)

> **"Have Something. Need Something. Lock In an Exchange."**

A global, mobile-first, 100% cashless barter-first exchange ecosystem built with Next.js (App Router), React, TypeScript, Tailwind CSS, and Supabase (PostgreSQL + RLS + Auth + Storage + Realtime).

## Core Principles
- **Zero Cash:** No asking prices, no estimated monetary value, no cash top-ups, and no payment gateways for exchanges.
- **Guest-Friendly:** Publish an exchange listing without creating an account using cryptographic, hashed guest management tokens.
- **Privacy by Default:** Personal contact details remain hidden until explicitly shared via **"SHARE MY INFO"** in private chat.
- **EXs Economy:** Non-monetary recognition points (`EXs`) backed by an immutable, append-only ledger and dual-confirmation completion.

## Project Structure
- `docs/` — Project Audit, PRD, System Architecture, UI/UX Design System, and Deployment Guide.
- `supabase/migrations/` — PostgreSQL schema, RLS policies, and seed data (20 categories, EX rules, EX notification templates).
- `src/app/` — Mobile-first & desktop pages (`/`, `/explore`, `/list`, `/exchange`, `/community-exchange`, `/business-exchange`, `/ex-changeable`, `/school`, `/exs`, `/founding-exchangers`, `/profile`, `/admin`, `/legal`).
- `src/lib/` — Modular domain logic (`validation/no-cash`, `auth/rbac`, `auth/guest-token`, `proposals/state-machine`, `ex-rewards/ledger`, `notifications/templates`, `ai-agents/registry`).

## Local Development & Verification
```bash
cp .env.example .env.local
npm install
npm run test        # Run Vitest unit & journey tests
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint check
npm run build       # Production Next.js build
npm run dev         # Start local dev server on http://localhost:3000
```
