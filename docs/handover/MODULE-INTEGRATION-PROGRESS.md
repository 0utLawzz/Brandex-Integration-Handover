# Brandex Module Integration - Project Log

**Status:** Integration implementation complete; awaiting owner review of unresolved business rules

**Development branch:** `integration/shared-modules-development`

**Foundation repository:** `Brandex-Database-CMS`

**Protection rule:** Existing repository production branches, databases, deployments, and historical data are not changed. Database testing may use a disposable development database or PGlite only.

## Completed

- [x] Repository inventory and unified architecture retained from the existing consolidation plan.
- [x] Fresh Shared Database design delivered.
- [x] Isolated integration branch created from the CMS foundation.
- [x] Brandex Workflow design system investigated and documented separately.
- [x] Terminology glossary and database design retained as source references.
- [x] Baseline dependencies restored and baseline typecheck/tests/build verified.
- [x] Staff-facing terminology mappings added for stages and known Certificate/Demand Note sub-stages.
- [x] Forward-only evidence, receipt/service, opposition hold and configurable deadline migration added for disposable testing.
- [x] PGlite migration-test environment passed with the new integration migration.
- [x] Boss Approval Panel route and exact identity-confirmation server function added.
- [x] Configurable deadline-rule and stage-work-completion data model added.
- [x] Legal evidence, service, deadline assessment, publication assessment, opposition hold, and payment-readiness entry flows connected to server-side functions.
- [x] Stage-work completion and approved execution paths added; charges use the linked client's agreed stage fee and do not advance legal workflow.
- [x] Approval request/decision/execution flow added with identity snapshots, stale-case checks, and same-user exception logging.
- [x] Lifecycle/archive protections, active-opposition hold enforcement, and audit history added in forward-only migrations.
- [x] Branding reference, terminology mappings, and regression coverage included.
- [x] Final TypeScript check, full unit/PGlite suite, and production build completed on the isolated branch.
- [x] Completed independent evidence/document-event usability work: dispatch and physical receipt entry, verified-evidence filtering, authenticated opposition-deadline assessor, unresolved deadline support, and publication/readiness/hold history display.
- [x] Improved the Approval Panel dialog for short and mobile viewports without changing role or permission rules.

## In progress

- [x] Reconcile the existing CMS modules with the integration requirements without replacing their design.
- [x] Replace the initial short-label maps for stages and known Certificate/Demand Note sub-stages without changing stored compatibility values.
- [x] Add the evidence, receipt, legal service, opposition hold, deadline, and payment-readiness data model in a forward-only migration.
- [x] Implement the UI entry flows for evidence, service, legal/operational deadline assessments, holds, and payment readiness.
- [x] Implement approval execution events and stage-work RPC integration end-to-end.
- [x] Add disposable PGlite migration coverage for workflow, opposition, financial, and role invariants.
- [x] Preserve existing module behavior in the CMS foundation and keep Agent Payables separate from Client Ledger payments.

## Existing foundation modules

| Module | Current implementation | Integration status |
|---|---|---|
| Case Data-Sheet | CMS pages, Supabase tables, workflow and document records | Integrated with distinct evidence and physical-receipt/service events |
| Publication Pipeline | CMS publication page and registry matching | Configurable publication assessments; statutory deadlines are not inferred |
| Client Ledger | Unified ledger tables and CMS payments page | Stage-work charge path uses approved link and agreed fee; Agent Payables remain separate |
| Workflow and document status | Existing CMS workflow, history, documents and stage controls | Stage-work completion is distinct from legal workflow advancement |
| Approval and instruction | Boss Approval Panel and server functions | Implemented for stage-work completion only; role remains Admin pending owner role mapping |
| Evidence and opposition | Evidence/service/hold/deadline records and UI | Implemented with reliable-information holds and verified legal-service requirements |

## Blockers

- Formal expansions and legal titles for identity-card and organization abbreviations.
- Exact city and case-series meanings.
- TM-56/TM-57 full meanings and applicable extension form.
- Verified statutory publication and opposition response periods.
- Legal response deadline recipient and service proof requirements.
- Demand Note acknowledgement and payment-readiness process.
- Owner approval of Owner/Operator role mapping.
- Whether existing one-/two-calendar-month values are only internal operational reminders.

## Validation

- TypeScript check (`npm run lint`): PASS.
- Full Vitest and PGlite suite: 234 tests PASS (10 files).
- Vite production build: PASS; existing large-chunk advisory remains.
- `git diff --check`: PASS.
- Existing production databases and deployments: unchanged.

## Remaining owner-review items

- Confirm formal legal titles and meanings for TM-56/TM-57, city and case-series codes, and all unresolved abbreviations.
- Confirm authoritative statutory publication/opposition periods, acceptable legal-service evidence, and applicable extension form.
- Confirm role mapping for Owner/Operator/Boss; implementation currently authorizes the repository's existing Admin role.
- Confirm Demand Note acknowledgement and payment-readiness business rules and whether prior calendar periods remain operational reminders only.
- Permanent case deletion protection, stage-work/Ledger separation, final Owner/Operator/Boss role mapping, final publication/Demand Note legal gates, and remaining deadline/evidence/service decisions are intentionally deferred by owner direction pending practical application testing. They remain known limitations, not resolved findings.

## Handoff

- Current branch: `integration/shared-modules-development`.
- Verified handover commit pushed to the private continuation repository: `e81f1e78de606e6d418b8d57d31c2795338ed91b`.
- The resumed audit is documented in [RESUMED-AUDIT-REPORT.md](RESUMED-AUDIT-REPORT.md); unresolved business, legal, and permission decisions are listed in [OWNER-DECISIONS-REQUIRED.md](OWNER-DECISIONS-REQUIRED.md).
- The audit documentation edits are local and uncommitted. No merge, production deployment, production migration, or historical data import has occurred.
- Review the audit findings and owner decisions before any substantive code or permission changes.
