# STEP 3 — SYSTEM ARCHITECTURE

## 1. High-Level Architecture
- **Frontend & BFF:** Next.js (App Router), React, TypeScript, Tailwind CSS, PWA manifest & service worker.
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth (Email/Password, Google OAuth) + Supabase Storage + Supabase Realtime.
- **Modular Domain Services (`src/lib/`):**
  - `auth/` — Session, RBAC guards, guest token hashing & verification.
  - `listings/` — CRUD, 3 preferred options, property workflows, duplication, bulk creation.
  - `proposals/` — State machine, counteroffers, dual-confirmation completion.
  - `chat/` — Realtime private messaging, `SHARE MY INFO` explicit consent & audit.
  - `ex-rewards/` — Configurable rules engine, immutable ledger, anti-fraud, achievements.
  - `notifications/` — Branded EX templates, multi-channel dispatcher (in-app, email, push, extensible WhatsApp).
  - `communities/` & `events/` — Community spaces, EX Changeable markets, EX Changeable School.
  - `analytics/` — PostgreSQL KPI aggregations + non-PII GA4 bridge.
  - `ai-agents/` & `social/` — 8 AI agents with 3-tier permission boundaries + official OAuth social adapters.
  - `admin/` — 14-role RBAC enforcement & immutable audit logging.

## 2. Database ER Diagram
```mermaid
erDiagram
    users ||--o{ listings : "owns"
    users ||--o{ business_profiles : "manages"
    users ||--o{ user_roles : "has"
    users ||--o{ ex_ledger : "earns/spends"
    categories ||--o{ listings : "categorizes"
    listings ||--o{ listing_preferences : "has max 3"
    listings ||--o{ listing_media : "has"
    listings ||--o{ property_details : "optional"
    guest_tokens ||--o{ listings : "manages"
    listings ||--o{ exchange_proposals : "target"
    exchange_proposals ||--o{ proposal_items : "offers"
    exchange_proposals ||--o{ conversations : "spawns"
    conversations ||--o{ messages : "contains"
    conversations ||--o{ contact_share_audits : "logs"
    communities ||--o{ community_members : "has"
    events ||--o{ event_registrations : "has"
    schools ||--o{ school_clubs : "has"
```

## 3. Exchange Proposal State Machine
```mermaid
stateDiagram-v2
    [*] --> pending : Proposal Submitted
    pending --> counteroffered : Owner Counteroffers
    counteroffered --> pending : Proposer Counters
    pending --> accepted : Owner Accepts
    counteroffered --> accepted : Party Accepts
    pending --> rejected : Owner Rejects
    pending --> withdrawn : Proposer Withdraws
    pending --> expired : TTL Reached
    accepted --> agreed : Final Terms Locked
    agreed --> completed : Both Parties Confirm
    agreed --> disputed : Dispute Raised
    agreed --> cancelled : Mutual/Admin Cancel
```

## 4. Guest Listing Security Flow
1. Guest submits listing + email/phone + CAPTCHA token.
2. Server generates `rawToken = crypto.randomBytes(32).toString('hex')`.
3. Server stores `token_hash = sha256(rawToken)` in `guest_tokens` with `expires_at` and `revoked_at = null`.
4. Management link (`?token=<rawToken>` sent ONLY via private email, never logged or put in public URLs/analytics).
5. When guest registers with matching email, they can **Claim Listings** via `/api/guest/claim` which verifies ownership and transfers `user_id`.

## 5. EXs Immutable Ledger Design
- Table `ex_ledger`: `id`, `user_id`, `delta` (integer, positive or negative), `activity_type`, `reference_id`, `reason`, `status` (`posted` | `reversed`), `adjusted_by` (nullable admin UUID), `created_at`.
- **Invariants:**
  - `UPDATE` and `DELETE` are blocked via DB trigger/RLS on `ex_ledger`.
  - Duplicate reward prevention via unique constraint on `(user_id, activity_type, reference_id)` for exchange/event rewards.
  - Self-exchange prevention: `proposer_id != receiver_id` enforced at DB and API level.
  - Dual confirmation required: `proposer_confirmed_at IS NOT NULL AND receiver_confirmed_at IS NOT NULL`.

## 6. Role-Based Access Control (14 Roles)
`super_admin`, `platform_admin`, `operations_manager`, `content_manager`, `listing_moderator`, `community_manager`, `event_manager`, `ex_rewards_manager`, `business_verification_manager`, `school_programme_coordinator`, `customer_support`, `data_analyst`, `social_media_manager`, `ai_agent_supervisor`.
Each role maps to granular permission scopes in `src/lib/auth/rbac.ts`.

## 7. AI Agent Permission Boundaries
- **Automatic:** Content Research, Analytics weekly digests, Operations anomaly alerts, Draft generation.
- **Approval Required:** Publishing social posts, sending marketing campaigns, public community replies, website story publication.
- **Restricted (Human Only):** Account suspensions, EX ledger adjustments, property document verification, minor safeguarding decisions.
