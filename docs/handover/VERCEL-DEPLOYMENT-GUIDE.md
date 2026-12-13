# Vercel Private Testing Preview Guide

## Status and scope

This project is prepared for a Vercel Preview deployment from the dedicated Git branch `preview/vercel-testing`. No Vercel project credentials or CLI are available in this environment, so no Vercel project was created and no deployment URL is claimed.

The GitHub repository is private. The owner has supplied the initial Brandex Supabase project (`https://wkbyogrbplmdtbaklzmv.supabase.co`) for non-production testing. The project may be retained and is not assumed disposable. Use only synthetic records and development feedback. Do not connect an original repository's production project, real office users, real client records, the Brandex production domain, or production secrets.

## Vercel compatibility audit

| Setting | Required value |
|---|---|
| Framework preset | Vite |
| Project root | Repository root (contains `package.json`, `index.html`, `vite.config.ts`, and `vercel.json`) |
| Install command | `npm install` |
| Build command | `npm run build` |
| Output directory | `dist` |
| Node.js | Select Node.js 22.x in Vercel; `package.json` requires Node.js 20 or newer |
| Preview branch | `preview/vercel-testing` |
| Production branch | Keep separate; do not promote this testing branch or enable a production deployment |

`vercel.json` declares the Vite framework, install/build commands, output directory, and an SPA rewrite to `/index.html` so direct navigation and refreshes on Wouter routes resolve to the application. The main application is a static React/Vite SPA that connects directly to Supabase through the browser SDK. The optional Google Drive document-generation feature adds one Node.js Vercel Function at `api/workflow/documents.ts`; it authenticates the current Supabase user and calls the Apps Script endpoint using server-only environment variables. The function refuses production execution and requires explicit Preview enablement.

The `src/lib/database.test.ts` file uses Node.js filesystem APIs only in the Vitest development/test process; it is not imported by the production entry point. The two Deno Edge Functions under `supabase/functions/` are Supabase-hosted functions, not Vercel functions. No browser call to `supabase.functions.invoke` was found in the application source. Their operation is separate and optional for the main UI unless external sync/payment-status integrations are explicitly required.

### GitHub import procedure

1. In Vercel, import the private repository `0utLawzz/Brandex-Integration-Handover`. Authorize repository access only through Vercel's GitHub integration; do not paste a GitHub token into source or documentation.
2. Set the project root to `.` (repository root) and confirm the build settings in the table above.
3. Configure the two public Preview variables listed in [Environment Variables](ENVIRONMENT-VARIABLES.md) for the owner-supplied non-production project. Configure the additional server-only Google Apps Script variables only if the owner has approved a test deployment and test folder.
4. Set the deployment protection option to Vercel Authentication or another owner-approved access restriction. Do not assume the Supabase login screen alone prevents public access to the preview URL.
5. Configure Preview deployments for `preview/vercel-testing`. Keep the Production branch separate and do not click Promote to Production.
6. Do not add a custom domain or alter DNS.
7. Deploy, then use the deployment-specific Preview URL to configure the exact Supabase Auth redirect URL. Do not add a broad wildcard redirect.

Plan availability for deployment protection and private GitHub access depends on the owner's Vercel account. Confirm any paid-plan requirement before enabling paid features.

## Build and install notes

The repository currently has `bun.lock` but no `package-lock.json`; the checked-in Vercel install command is `npm install`. This command succeeded in the development checkout, but dependency resolution is not locked by npm. Keep the existing command for this preview; review deterministic lockfile strategy separately before release.

Installing the current manifest reported three dependency advisories (two moderate, one high). No dependency upgrade was performed as part of deployment preparation. Review and resolve advisories in an approved development change before production use.

## Preview smoke test

After Vercel has been configured and the owner-supplied Supabase project's identity, schema, and migration history have been reviewed:

1. Confirm the deployment URL is a Vercel Preview URL and protected by the configured access control.
2. Confirm the sign-in page loads and test-only invited staff can sign in.
3. Confirm dashboard and navigation load.
4. Open a synthetic case in the Case Data-Sheet and exercise only approved, non-financial test transitions.
5. Open the Approval Panel and inspect test requests; do not execute work that may create a Ledger charge.
6. Open the Ledger interface and confirm it displays only synthetic testing data; do not record real payments or receipts.
7. Confirm a direct refresh on `/approvals`, `/payments`, and `/record/<synthetic-id>` returns the SPA rather than a Vercel 404.
8. Inspect the browser network panel and Supabase project reference to ensure requests point only to the supplied non-production project.
9. Record each result in `DEPLOYMENT-AND-DATABASE-STATUS.md`.

No login, route, database, or browser flow is considered verified until performed against the actual protected Preview deployment and the owner-supplied non-production project.
