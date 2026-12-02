# STEP 2 — PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Product:** LOCK IN EXCHANGE (`lockinexchange.com`)  
**Brand Abbreviation:** EX  
**Tagline:** *"Have Something. Need Something. Lock In an Exchange."*  

## 1. Product Vision & Non-Negotiable Rules
LOCK IN EXCHANGE is a global, cashless, barter-first exchange ecosystem.
- **Zero Cash:** No asking price, no estimated monetary value, no price range, no cash top-ups, no payment gateway for exchanges.
- **Asset Types:** Products ↔ Products, Products ↔ Services, Services ↔ Services, Equipment, Property/Land (specialized workflow).
- **Non-Custodial:** The platform facilitates discovery, matching, proposals, chat, and tracking. It does not own, inspect, or guarantee items, nor execute legal title transfers.
- **EXs Economy:** Non-monetary recognition points (`EXs`) earned through verified completed exchanges, approved events, and school/community participation. Never convertible to cash.

## 2. User Personas & Types
1. **Individual / Household Users** — exchanging unused home items, electronics, books, skills.
2. **Students** — exchanging textbooks, stationery, sports gear via EX Changeable School.
3. **Freelancers & Professionals** — exchanging skills/services for products or other services.
4. **Small Businesses & Registered Companies** — Business Exchange for B2B inventory/service swaps.
5. **Community Organisers & School Coordinators** — running EX Changeable markets and school clubs.
6. **Guest Visitors** — frictionless listing creation without mandatory registration.
7. **Platform Staff (14 RBAC Roles)** — Super Admin, Platform Admin, Operations, Content, Listing Mod, Community, Event, EX Rewards, Business Verification, School Coordinator, Support, Data Analyst, Social Media Manager, AI Agent Supervisor.

## 3. Core User Journeys
### 3.1 Guest Listing Journey
1. Visitor opens homepage → clicks **"List Something to Exchange"**.
2. Uploads photos/video, enters title, description, category/subcategory, listing type, condition, location.
3. Enters up to **3 Preferred Exchange Options** + toggles **"OPEN TO OTHER OFFERS"**.
4. Enters email or phone (email initial automated channel), accepts Terms & Privacy.
5. Passes bot/CAPTCHA check → publishes listing.
6. System generates unguessable management token (stored hashed in DB, emailed via secure link).
7. Later, guest can register/login and **claim** their guest listings into their account.

### 3.2 Exchange Proposal, Negotiation & Completion Journey
1. User A views User B's listing → clicks **"Make an Exchange Offer"** (or **"Save Listing"**).
2. User A selects one or more of their active listings/services + optional message → submits proposal.
3. User B receives **EX Notification** (e.g., *"Your new EX is sending you an offer!"*).
4. User B can **Accept**, **Reject**, or **Counteroffer** (*"Things are getting interesting. Your EX has a counteroffer."*).
5. Registered users negotiate in **In-App Private Chat**.
6. Personal info is hidden by default; either user can click **"SHARE MY INFO"** → explicit confirmation modal → audit-logged disclosure.
7. Both parties agree → status moves to `agreed`.
8. Both parties **independently confirm completion** → status moves to `completed` → EXs credited to both via immutable ledger.
9. Both parties can submit reviews.

## 4. Functional Divisions
- **A. Community Exchange:** Personal, household, skills, local discovery.
- **B. Business Exchange:** B2B profiles, verification, team accounts, B2B dashboard.
- **C. EX Changeable:** Physical community exchange markets (editions, organiser approval, impact reporting).
- **D. EX Changeable School:** Youth & education programme (*"Exchange. Reuse. Learn. Repeat."*), strict child safeguarding.
- **E. EXs Rewards:** Configurable points engine, immutable ledger, achievements/badges, leaderboards, future partner-sponsored offers.
- **F. Central Administration Panel:** 14-role RBAC, moderation queues, user/listing/exchange/community/event/EXs management, audit logs.
- **G. AI Agents & Social Media Ops:** Content calendar, UGC consent workflow, 8 specialized AI agents with 3-tier human-in-the-loop boundaries (Automatic / Approval Required / Restricted).
- **H. International & SEO/GEO:** Multi-country/city hierarchy, EN & NE (Nepali) i18n, structured data (JSON-LD), sitemaps, country regulatory rules.

## 5. Non-Functional Requirements
- **Mobile-First & PWA:** Fast load on mobile networks, responsive bottom nav (`Home`, `Explore`, `List`, `Exchange`, `Profile`), lazy-loaded optimized images.
- **Security & Privacy:** Supabase RLS, hashed guest tokens, zero PII in GA4/logs, file upload validation, rate limiting, GDPR data export/deletion.
- **Observability:** Internal PostgreSQL KPIs + GA4 (non-PII) + Sentry error tracking.
