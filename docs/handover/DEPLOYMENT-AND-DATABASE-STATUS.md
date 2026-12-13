# Deployment and Database Status

**Last checked:** 13 December 2026

**Repository:** [`0utLawzz/Brandex-Integration-Handover`](https://github.com/0utLawzz/Brandex-Integration-Handover), private

**Prepared and pushed branch:** [`preview/vercel-testing`](https://github.com/0utLawzz/Brandex-Integration-Handover/tree/preview/vercel-testing)

**Branch commit at start of this setup:** `f71bc471899663fd20d1decd53713d75896d5b8d`

## Current results

| Item | Status |
|---|---|
| Preview branch created locally | Complete; all existing uncommitted audit/integration changes were preserved when creating it |
| Current update scope | Workflow client/case and Google Drive document-generation integration on the dedicated Preview branch; main and production branches are unchanged |
| Vercel compatibility review | Complete; root Vite application, existing Vercel config, direct Supabase browser client, and SPA fallback reviewed |
| Vercel project/account authorization | Not available in this environment; Vercel CLI is not installed and no Vercel project linkage is present |
| Vercel Preview deployment | Not initiated from this environment; no Preview URL or successful deployment was verified. GitHub commit checks showed no statuses or Actions runs; reading the GitHub Deployments API was denied (HTTP 403), so an externally auto-triggered deployment could not be independently ruled out |
| Supabase requirement | Required by current app (PostgreSQL, Supabase JS client, Auth, RLS, Storage, database RPCs/triggers) |
| Owner-supplied Supabase project | `https://wkbyogrbplmdtbaklzmv.supabase.co` (reference confirmed from owner-provided URL only) |
| Supabase CLI/project authorization | Not available; no CLI, linked config, Supabase access token, or database password present |
| Actual database connectivity | Not verified; the URL alone is not database authentication |
| Migrations | 26 ordered migrations are present; PGlite tests apply them in sorted filename order. The new client/document migration has not been applied to the supplied hosted project; its remote migration history/schema is unknown |
| Seed data | No `seed.sql`; only PGlite test fixtures exist. Create synthetic UI records after project state and migrations are verified |
| Production systems | Untouched; no production project, database, DNS, domain, credentials, data, or deployment used |
| Deferred owner decisions | Still unresolved and tracked; known limitations, not resolved risks |

Local checks run after the current documentation updates: `npm run lint` passed, `npm test` passed (234 tests across 10 files, including 16 database migration tests), `npm run build` passed with the existing large-chunk advisory, and `git diff --check` passed. These checks do not establish hosted Supabase connectivity or Vercel deployment readiness beyond the recorded configuration review.

## Vercel configuration reviewed

`vercel.json` uses the repository root, Vite, `npm install`, `npm run build`, and `dist`, and rewrites SPA paths to `/index.html`. The package engine is Node.js `>=20`; select Node.js 22.x in Vercel. Direct routes and refresh behavior still require browser verification on the actual Preview.

The root has `bun.lock` but no `package-lock.json`, while Vercel is explicitly configured to install with npm. `npm install` worked locally, but dependency resolution is not locked by npm. The current manifest install reported three dependency advisories (two moderate and one high); no dependency upgrades were made.

## Required owner actions

1. In Supabase, verify the supplied project reference, project identity, current migration history, and whether any existing schema or data is present.
2. Configure the two Preview-only public variables listed in `ENVIRONMENT-VARIABLES.md` directly in Vercel.
3. Import the private GitHub repository into the owner's Vercel account, use root project settings from `VERCEL-DEPLOYMENT-GUIDE.md`, and restrict Preview access.
4. Deploy the dedicated preview branch and record the actual Vercel URL only after a successful deployment.
5. Review the migration dry-run against remote history before applying any missing migrations to the supplied project. Stop if objects exist without migration records or the dry-run suggests conflicts.
6. Invite synthetic test users, promote only the intended test profile, and verify RLS/Storage. Do not use real clients or financial transactions.
7. Add the exact Vercel Preview URL to Supabase Auth redirects after deployment; do not use a broad wildcard or production URL.

## Security limitations

- No application flow has yet been tested with the supplied hosted Supabase database.
- A Vercel Preview URL must be protected; Supabase login alone does not necessarily prevent public access to the static page.
- Public `VITE_*` Supabase values are visible in browser output by design; RLS and Auth must enforce all data access.
- Never put a service-role key, database password, access token, or optional Edge Function integration secret in Vercel browser environment variables.
- The new audit-identified deletion, financial posting, role mapping, legal gate, and deadline/evidence/service risks remain deferred known limitations.
- Do not use real client records, office data, or financial transactions in the preview.
