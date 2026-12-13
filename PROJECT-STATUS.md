# Brandex Integration Handover — Project Status

**Status:** Integration handover and dedicated Vercel Preview branch are prepared. The owner supplied a Supabase project URL; project state, database connection, migrations, and Vercel Preview deployment remain unverified.

## Completed milestones

- Repository inventory and consolidation architecture are documented.
- Fresh shared database design, terminology glossary, and Brandex Workflow design-system investigation are documented.
- Data-Sheet, Workflow/Publication, Client Ledger, evidence/opposition handling, and the scoped Boss Approval Panel are integrated in the isolated development branch.
- Two forward-only Supabase migrations and PGlite regression coverage are included.
- The handover repository was created as private and the complete integration snapshot was pushed successfully.

## Current development phase

- **Repository:** [`0utLawzz/Brandex-Integration-Handover`](https://github.com/0utLawzz/Brandex-Integration-Handover) (private).
- **Working branch:** `preview/vercel-testing`.
- **Starting branch commit for this setup:** `f71bc471899663fd20d1decd53713d75896d5b8d`.
- **Supabase project provided by owner:** `https://wkbyogrbplmdtbaklzmv.supabase.co` (project reference from URL: `wkbyogrbplmdtbaklzmv`); no credentials or remote schema state were available.
- The private repository's default branch remains `integration/shared-modules-development`; do not change it.
- This repository is the continuation workspace, not a production deployment.
- Original Brandex repositories remain preserved and untouched.

## Pending work

- Import the pushed preview branch into the owner's Vercel account, restrict Preview access, and deploy without production promotion.
- Verify the supplied Supabase project identity and migration history/schema before any migration apply. Review the conditional data deletion in migration `20261003121144_unique_tm_number.sql` first.
- Owner enters `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for Preview directly in Vercel.
- Import/deploy only the `preview/vercel-testing` branch in Vercel; then test Auth, RLS, Storage, and synthetic user flows.
- Update deployment results in `docs/handover/DEPLOYMENT-AND-DATABASE-STATUS.md`.
- Continue independent integration milestones; the five owner-deferred decisions remain pending until practical application testing provides feedback.

## Known blockers and risks

- Admin currently has broader CMS access than a limited Boss approval role; the Owner/Operator/Boss mapping is unresolved.
- Approved stage-work execution currently creates a Ledger charge in the same operation, contrary to the required separation of execution and financial posting.
- Case deletion remains possible under existing Admin permissions, and workflow-history rows may cascade on case deletion.
- Publication-period validation and the Demand Note update path do not enforce the required verified-assessment gate.
- Legal deadline rules, service evidence, extension terminology, Demand Note/payment-readiness rules, and unresolved business codes require owner decisions.
- See the audit report for evidence, severity, affected files, and recommended actions.

## Important decisions and safeguards

- Keep all three original Brandex repositories, production deployments/databases, and historical data untouched. Migrations remain unapplied to the supplied project.
- This task authorizes committing and pushing these verified documentation updates only to `preview/vercel-testing`; do not deploy, import historical records, apply production migrations, or merge.
- Preserve the distinctions between preliminary evidence, official dispatch, physical receipt, and verified legal service.
- Reliable opposition information can create a workflow hold; an unverified report must not create a legal response deadline.
- Demand Note eligibility, acknowledgement, and physical receipt are separate events.
- Approval is not execution, and execution is not a financial charge. Charge stage work only after authorized confirmation of actual completed work.
- Keep STOPPED, CANCELLED, COMPLETED, and ARCHIVED distinct. Do not permanently delete cases, financial records, or audit history.
- Do not infer statutory periods or extension forms from office practice.

## Validation evidence

Audit-run checks are recorded in [the resumed audit report](docs/handover/RESUMED-AUDIT-REPORT.md). After the current deployment-documentation updates, `npm run lint` passed, `npm test` passed (234 tests across 10 files, including 16 database migration tests), `npm run build` passed with the existing large-chunk advisory, and `git diff --check` passed.

No live Supabase project, production database, deployment, or browser acceptance flow was exercised during the audit.

## Next recommended actions

1. In Vercel, import the private repository and deploy only the `preview/vercel-testing` branch with Preview protection enabled.
2. Verify the owner-supplied Supabase project and follow `docs/handover/SUPABASE-TEST-SETUP.md`; enter only its public URL and publishable key in Vercel Preview settings.
3. Perform the documented synthetic browser journey and capture verified results. Do not connect production systems or treat the deferred audit risks as resolved.
