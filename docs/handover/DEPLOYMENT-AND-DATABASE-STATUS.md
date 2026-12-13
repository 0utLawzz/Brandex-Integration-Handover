# Deployment and Database Status

**Last checked:** 13 December 2026

**Repository:** [`0utLawzz/Brandex-Integration-Handover`](https://github.com/0utLawzz/Brandex-Integration-Handover), private

**Prepared and pushed branch:** [`preview/vercel-testing`](https://github.com/0utLawzz/Brandex-Integration-Handover/tree/preview/vercel-testing)

**Preview preparation commit:** `33ccfbea07c83a065e6943ab4d5b79f92c539d15`

**Latest branch commit:** `690c7e431424c5ef5332467c52be0db2a56f5d8f`
**Base development state:** `integration/shared-modules-development` at `e81f1e78de606e6d418b8d57d31c2795338ed91b`

## Current results

| Item | Status |
|---|---|
| Preview branch created locally | Complete; all existing uncommitted audit/integration changes were preserved when creating it |
| Preview branch pushed to GitHub | Verified; branch `preview/vercel-testing` points to `690c7e431424c5ef5332467c52be0db2a56f5d8f` |
| Vercel compatibility review | Complete; root Vite application, existing Vercel config, direct Supabase browser client, and SPA fallback reviewed |
| Vercel project/account authorization | Not available in this environment; Vercel CLI is not installed and no Vercel project linkage is present |
| Vercel Preview deployment | Not initiated from this environment; no Preview URL or successful deployment was verified. GitHub commit checks showed no statuses or Actions runs; reading the GitHub Deployments API was denied (HTTP 403), so an externally auto-triggered deployment could not be independently ruled out |
| Supabase requirement | Required by current app (PostgreSQL, Supabase JS client, Auth, RLS, Storage, database RPCs/triggers) |
| Disposable Supabase project | Not created or linked |
| Migrations | 25 ordered migrations are present; PGlite applies them in sorted filename order. No hosted disposable project application has been verified |
| Seed data | No `seed.sql`; only PGlite test fixtures exist. Create synthetic UI records after disposable project setup |
| Production systems | Untouched; no production project, database, DNS, domain, credentials, data, or deployment used |
| Deferred owner decisions | Still unresolved and tracked; known limitations, not resolved risks |

## Vercel configuration reviewed

`vercel.json` uses the repository root, Vite, `npm install`, `npm run build`, and `dist`, and rewrites SPA paths to `/index.html`. The package engine is Node.js `>=20`; select Node.js 22.x in Vercel. Direct routes and refresh behavior still require browser verification on the actual Preview.

The root has `bun.lock` but no `package-lock.json`, while Vercel is explicitly configured to install with npm. `npm install` worked locally, but dependency resolution is not locked by npm. The current manifest install reported three dependency advisories (two moderate and one high); no dependency upgrades were made.

## Required owner actions

1. Create a separate disposable Supabase project and securely retain its reference and credentials.
2. Configure the two Preview-only public variables listed in `ENVIRONMENT-VARIABLES.md` directly in Vercel.
3. Import the private GitHub repository into the owner's Vercel account, use root project settings from `VERCEL-DEPLOYMENT-GUIDE.md`, and restrict Preview access.
4. Deploy the dedicated preview branch and record the actual Vercel URL only after a successful deployment.
5. Apply the full migration sequence to the disposable project only, then invite test users, grant Admin to a disposable test profile, and verify RLS/Storage.
6. Add the exact Vercel Preview URL to test Supabase Auth redirects after deployment; do not use a broad wildcard or production URL.

## Security limitations

- No application flow has yet been tested with a real hosted disposable Supabase database.
- A Vercel Preview URL must be protected; Supabase login alone does not necessarily prevent public access to the static page.
- Public `VITE_*` Supabase values are visible in browser output by design; RLS and Auth must enforce all data access.
- Never put a service-role key, database password, access token, or optional Edge Function integration secret in Vercel browser environment variables.
- The new audit-identified deletion, financial posting, role mapping, legal gate, and deadline/evidence/service risks remain deferred known limitations.
- Do not use real client records, office data, or financial transactions in the preview.
