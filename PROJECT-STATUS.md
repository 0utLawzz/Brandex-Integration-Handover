# Brandex Integration Handover — Project Status

**Status:** Core Workflow client/case and Google Drive document-generation integration has been added on the dedicated Vercel Preview branch. The owner-supplied Supabase project, new migration, Apps Script connection, and Vercel Preview deployment remain unverified.

## Completed milestones

- Repository inventory and consolidation architecture are documented.
- Fresh shared database design, terminology glossary, and Brandex Workflow design-system investigation are documented.
- Data-Sheet, Workflow/Publication, Client Ledger, evidence/opposition handling, and the scoped Boss Approval Panel are integrated in the isolated development branch.
- Three forward-only Supabase migrations and PGlite regression coverage are included.
- Integrated Workflow client profile fields and case-level document details into the shared CMS.
- Added an explicit, reasoned CMS-client-to-Ledger-account link with an audited unlink path; client records are never merged by matching names or codes.
- Added a server-side, administrator-only Google Drive document-generation function for the Trademark Application Form (TM-1) and Agent Authorization Form (TM-48) drafts. The function is disabled by default, blocks Production, and records append-only history.
- The handover repository was created as private and the complete integration snapshot was pushed successfully.

## Current development phase

- **Repository:** [`0utLawzz/Brandex-Integration-Handover`](https://github.com/0utLawzz/Brandex-Integration-Handover) (private).
- **Working branch:** `preview/vercel-testing`.
- **Preview branch base before this integration work:** `f71bc471899663fd20d1decd53713d75896d5b8d`.
- Integrated Workflow client/case directory and draft document-generation UI are implemented locally and verified in Playwright with synthetic responses.
- **Supabase project provided by owner:** `https://wkbyogrbplmdtbaklzmv.supabase.co` (project reference from URL: `wkbyogrbplmdtbaklzmv`); no credentials or remote schema state were available.
- The private repository's default branch remains `integration/shared-modules-development`; do not change it.
- This repository is the continuation workspace, not a production deployment.
- Original Brandex repositories remain preserved and untouched.

## Pending work

- Import the pushed preview branch into the owner's Vercel account, restrict Preview access, and deploy without production promotion.
- Verify the supplied Supabase project identity and migration history/schema before any migration apply. Review the conditional data deletion in migration `20261003121144_unique_tm_number.sql` first.
- Owner enters `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Preview directly in Vercel. Optional Drive generation requires the additional Preview-only server variables in `docs/handover/ENVIRONMENT-VARIABLES.md`.
- Import/deploy only the `preview/vercel-testing` branch in Vercel; then test Auth, RLS, Storage, and synthetic user flows.
- Verify the Apps Script endpoint, permissions, templates, and generated Drive links with owner-provided Preview configuration.
- Update deployment and hosted-service results in `docs/handover/DEPLOYMENT-AND-DATABASE-STATUS.md`.
- Continue independent integration milestones; the five owner-deferred decisions remain pending until practical application testing provides feedback.

## Known blockers and risks

- Admin currently has broader CMS access than a limited Boss approval role; the Owner/Operator/Boss mapping is unresolved.
- Approved stage-work execution currently creates a Ledger charge in the same operation, contrary to the required separation of execution and financial posting.
- Case deletion remains possible under existing Admin permissions, and workflow-history rows may cascade on case deletion.
- Publication-period validation and the Demand Note update path do not enforce the required verified-assessment gate.
- Legal deadline rules, service evidence, extension terminology, Demand Note/payment-readiness rules, and unresolved business codes require owner decisions.
- Google Picker is not configured; staff can save a Drive folder URL or identifier. No live Apps Script, Google Drive, hosted database, or Vercel function call has been verified.
- See the audit report for evidence, severity, affected files, and recommended actions.

## Important decisions and safeguards

- Keep all three original Brandex repositories, production deployments/databases, and historical data untouched. Migrations remain unapplied to the supplied project.
- Commit and push only the verified development changes to `preview/vercel-testing`; do not deploy, import historical records, apply migrations to the hosted project, or merge.
- Preserve the distinctions between preliminary evidence, official dispatch, physical receipt, and verified legal service.
- Reliable opposition information can create a workflow hold; an unverified report must not create a legal response deadline.
- Demand Note eligibility, acknowledgement, and physical receipt are separate events.
- Approval is not execution, and execution is not a financial charge. Charge stage work only after authorized confirmation of actual completed work.
- Keep STOPPED, CANCELLED, COMPLETED, and ARCHIVED distinct. Do not permanently delete cases, financial records, or audit history.
- Do not infer statutory periods or extension forms from office practice.

## Validation evidence

Audit-run checks are recorded in [the resumed audit report](docs/handover/RESUMED-AUDIT-REPORT.md). Current local checks: `npm run lint` passed, `npm test` passed (238 tests across 11 files, including the new migration and document mapping tests), `npm run build` passed with the existing large-chunk advisory, and `git diff --check` passed. Playwright verified the synthetic client directory and a synthetic case's Workflow/document panel after correcting the local mock Auth CORS response.

No live Supabase project, production database, Apps Script, or deployment was exercised. Playwright used local synthetic browser responses only and does not verify database or Drive connectivity. Google Fonts requests were unavailable in the test environment.

## Next recommended actions

1. Review and authorize the local integration changes before they are committed or pushed to `preview/vercel-testing`.
2. Verify the owner-supplied Supabase project and follow `docs/handover/SUPABASE-TEST-SETUP.md`; enter only its public URL and publishable key in Vercel Preview settings.
3. Import the private repository into Vercel and deploy only `preview/vercel-testing` as a protected Preview, then verify the hosted Auth, RLS, Storage, and synthetic user flows.
4. Configure and verify the Preview-only Apps Script/Drive connection. Do not connect production systems or treat deferred audit risks as resolved.
