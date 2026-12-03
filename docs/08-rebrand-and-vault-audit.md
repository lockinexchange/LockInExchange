# REBRANDING, VAULT & ECOSYSTEM AUDIT REPORT

**Date:** 2026-12-03  
**Scope:** Full audit of `lockinexchange.com` codebase prior to Rebrand Architecture, `ExP` Rename, Online Exchange Vault, and EX Changeable School Campaign Application System.

---

## 1. Brand Reference Audit ("Lock In Exchange" → Central `BRAND` Config)
Hardcoded `"LOCK IN EXCHANGE"` / `"Lock In"` occurrences identified for replacement with `BRAND.name` (`src/lib/brand/config.ts`):
- **Header & Footer:** `src/components/BrandLogo.tsx`, `src/components/Navbar.tsx`, `src/components/Footer.tsx`
- **Metadata & PWA:** `src/app/layout.tsx`, `src/app/manifest.ts`, `src/app/sitemap.ts`
- **Core Pages:** `src/app/page.tsx`, `src/app/about/page.tsx`, `src/app/how-it-works/page.tsx`, `src/app/legal/page.tsx`, `src/app/listings/[id]/page.tsx`, `src/app/explore/[category]/page.tsx`, `src/app/ex-changeable/page.tsx`, `src/app/admin/page.tsx`
- **Backend / APIs:** `src/app/api/health/route.ts`, `src/lib/i18n/dictionaries.ts`, `src/lib/social/manager.ts`

## 2. Points Terminology Audit ("EXs" → "ExP — Exchange Points")
All occurrences of `EXs` / `EX points` identified for consistent replacement with `ExP` (`ExP Balance`, `Earn ExP`, `ExP History`, `ExP Achievements`, `ExP Leaderboard`, `ExP Rewards`):
- `src/lib/ex-rewards/ledger.ts`
- `src/lib/notifications/templates.ts`
- `src/app/exs/page.tsx` → migrated to `src/app/exp/page.tsx` (with `/exs` redirecting to `/exp`)
- `src/components/Navbar.tsx`, `src/components/Footer.tsx`, `src/app/page.tsx`, `src/app/exchange/page.tsx`, `src/app/how-it-works/page.tsx`, `src/app/about/page.tsx`, `src/app/admin/page.tsx`

## 3. Prioritized Feature Gaps

| Severity | Gap | Affected Location | Action |
| :--- | :--- | :--- | :--- |
| **Critical** | Hardcoded `"Lock In"` brand identity | `BrandLogo.tsx`, `layout.tsx`, `page.tsx`, etc. | Centralize in `src/lib/brand/config.ts` and redesign logo around **EXCHANGE** + **X** symbol |
| **Critical** | Missing Online Exchange Vault (submission, custody state machine, QR intake, event allocation, user & admin views) | New `/exchange-vault`, `/api/vault`, `supabase/migrations/0004_...sql` | Implement full 8-stage custody workflow & RBAC |
| **High** | Points still named `EXs` instead of `ExP` | `ledger.ts`, `templates.ts`, `/exs`, UI | Rename everywhere to `ExP` + `<ExpIcon />` |
| **High** | EX Changeable School lacks interactive School Application & Admin Approval workflow | `src/app/ex-changeable/page.tsx`, `/api/school-applications`, `/admin` | Implement 9-stage school application & review workflow |
| **Medium** | RBAC missing `vault_manager`, `vault_inventory_officer`, `school_programme_manager`, `exp_manager` | `src/lib/auth/rbac.ts` | Expand RBAC matrix with strict Vault custody guards |
