# Document 7 — User Portal & Role Guides

In-app interactive documentation is live at **`/help`** (`src/app/help/page.tsx`).

## Summary by Role
- **Public Visitor:** Discovery, search, nearby coarsened map, event proposals, school applications.
- **Guest Lister:** Single-listing creation and HMAC-signed `/guest/manage` control; email-verified account claiming.
- **Registered Member:** `/profile`, `/exchange`, `/exp` gated by Supabase Auth (`useAuth()` + `getAuthenticatedUser()`), with zero hardcoded demo identities.
- **Business & School Coordinators:** Division-specific cashless listings, business verification, and safeguarding-compliant school swap clubs.
- **Administrators:** Role-scoped `/admin` tabs with `Active Role View` restricted strictly to `adminUser.roles`.
