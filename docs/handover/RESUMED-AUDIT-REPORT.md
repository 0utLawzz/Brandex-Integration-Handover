# Brandex Resumed Audit Report

**Scope:** Source and documentation audit of the existing integration snapshot. This is not a new inventory or implementation pass.

**Workspace:** Private `0utLawzz/Brandex-Integration-Handover`, branch `integration/shared-modules-development`, verified handover commit `e81f1e78de606e6d418b8d57d31c2795338ed91b`.

**Safety:** No application code, permissions, migrations, production systems, deployments, or historical data were changed. The migrations were not applied to production. This report and related status corrections are documentation-only local edits and are not committed or pushed.

## Executive summary

The handover destination and branch are established, and the integration snapshot contains the documented modules and forward-only migrations. The audit found material gaps between several required business safeguards and the current implementation. In particular, a case can be permanently deleted under existing Admin permissions; publication/Demand Note handling does not consistently enforce verified assessments; and approved stage-work execution can create a Ledger charge in the same operation. These require owner review and a separately authorized development remediation task before release consideration.

## Findings

### A. Database migrations and integrity

#### A1. Permanent case deletion remains possible — High

**MISSING**

`supabase/migrations/202608280001_brandex_datasheet.sql` creates an Admin delete policy for `trademarks` (around lines 223–225). The later role-closure migration grants authenticated delete permission without removing that policy. The workflow-history relation in `supabase/migrations/202609220002_trademark_workflow_history.sql` uses `ON DELETE CASCADE` (around lines 6–8). The integration migrations do not close this path. This conflicts with the requirement to retain cases, financial records, and audit history; deletion can also cascade historical rows.

**Recommended action:** In a separate, approved development change, remove case deletion from the effective authorization surface and design retention-safe handling for all child records. Verify Admin and non-Admin paths using disposable database tests. Do not apply a change to production as part of this audit.

#### A2. Deadline assessment can reference another opposition's service event — Medium

**PARTIALLY COMPLETE**

`202612120002_integration_operations.sql`, function `validate_opposition_deadline_assessment`, verifies that the referenced event is `legally_served` and that a verified deadline has a due date and legal source. It does not verify that the service event belongs to the same opposition/case as the assessment. The UI in `src/components/CaseLegalEventsSection.tsx` also supplies `assessed_by: null` (around line 175), and the database does not require an actor for a verified opposition deadline assessment.

**Recommended action:** Bind the assessment to a service event belonging to the same opposition/case and persist the authenticated reviewer. Add negative tests for cross-case and cross-opposition references.

#### A3. Publication-period verification is not a progression gate — High

**MISSING**

`supabase/migrations/202609250001_workflow_enforcement.sql` permits the Stage 3 Published → Demand Note Received transition (around lines 87–93) without requiring a verified publication-period assessment. The integration migration adds publication assessments, but no gate enforces one before this transition. The legacy `opposition_deadline` remains readable by `src/lib/api.ts` and `src/pages/PublicationPipelinePage.tsx`; the clearing trigger only clears it on a later trademark insert/update and does not backfill untouched rows.

**Recommended action:** Require a verified assessment for any business action that depends on the publication period, and stop presenting legacy values as verified legal deadlines. Keep any interim reminder explicitly operational and owner-approved.

#### A4. Demand Note receipt can bypass the hold/assessment workflow — High

**MISSING**

`src/lib/api.ts` (`markDemandNoteReceived` and `clearDemandNoteReceived`, around lines 1502–1520) directly updates `trademarks.demand_note_received` and `demand_note_date`. `src/pages/PublicationPipelinePage.tsx` calls these functions. This path does not require a verified publication assessment and is not blocked by the integration hold trigger, which only reacts to changes in `status` or `sub_status` in `202612120002_integration_operations.sql`.

**Recommended action:** Route Demand Note eligibility, acknowledgement, and physical receipt through separately validated, auditable events; enforce the opposition hold and verified-assessment rules at the database boundary.

#### A5. Migration ordering and rollback are forward-only — PARTIALLY COMPLETE

Both `202612120001_brandex_integration_distinctions.sql` and `202612120002_integration_operations.sql` are transaction-wrapped and applied in timestamp order by the PGlite test suite. They depend on existing `trademarks`, `opposition_events`, ledger schema, `current_brandex_role()`, and Supabase Auth objects. Migration 001 creates an initial approval-request function that migration 002 replaces with stricter Admin validation; stopping between these migrations leaves an intermediate authorization definition. No down migrations or rollback runbook are included. Migration 002 clears legacy deadline columns on future insert/update but does not backfill existing rows.

**Recommended action:** Keep the migrations as an ordered unit in disposable-database validation; document restore/forward-correction procedures before any live application. Do not execute against production during this audit.

### B. Boss Approval Panel and permissions

#### B1. Boss is not a separate limited role — Medium

**OWNER DECISION REQUIRED**

`src/components/AuthGate.tsx` protects application routes by authenticated session. `/approvals` uses this same gate; there is no distinct Boss authorization boundary. `src/lib/registryImport.ts` resolves existing `admin` and `viewer` roles, and `current_brandex_role()` in `202609250001_workflow_enforcement.sql` maps those roles to Admin or Viewer. Admin can reach the wider CMS and broad write actions; Viewer can read approval requests but cannot decide them. The panel itself is not a general case/ledger/document editor, but mapping a Boss to Admin grants broad CMS permissions.

**Recommended action:** Resolve the Owner/Operator/Boss mapping before changing permissions. Then test every route and sensitive action under each role. Do not silently expand the role model.

#### B2. Approval and execution are distinct records, but execution creates the charge — High

**PARTIALLY COMPLETE**

The approval request, decision, and execution tables are distinct; approval actions are restricted to `stage_work_completion`, identity snapshots are checked, and the case version is checked before execution. However, `execute_approved_stage_work` in `202612120002_integration_operations.sql` invokes `complete_stage_work`; that function inserts a Ledger charge when the stage rate is positive (around lines 215–279 and 318–369). Therefore approval is distinct from execution, but execution and financial posting are coupled. This conflicts with the required rule that execution is not itself a financial charge and charges follow authorized confirmation of actual completed work.

**Recommended action:** Keep approval, work execution/completion evidence, and financial posting as separately authorized and audited events. No financial or permission change is made by this report.

#### B3. Step-up authentication is not implemented — Medium

**PARTIALLY COMPLETE**

`src/pages/ApprovalPage.tsx` sends `p_step_up_evidence: null` (around line 69). The database field is free-form text; the current flow does not demonstrate MFA or recent reauthentication. Identity confirmation is present but is not step-up authentication.

**Recommended action:** Decide whether high-impact approval requires platform-supported reauthentication/MFA; if required, verify a server-validated signal rather than accepting client-provided text.

#### B4. Failed execution attempts are not reliably audited — Medium

**PARTIALLY COMPLETE**

`approval_execution_events` permits an `Execution Failed` result, but the execution function raises on failures and has no failure-event handler. Failed attempts can therefore leave no event in that table.

**Recommended action:** Define transactional failure-audit behavior so a failed execution is recorded without reporting success or masking the underlying error.

### C. Brandex design consistency

#### C1. Consolidated CMS and Approval Panel use the CMS palette rather than the original Workflow theme — PARTIALLY COMPLETE

**VERIFIED COMPLETE** as a documented difference; visual unification remains unapproved.

`docs/BRANDEX_DESIGN_SYSTEM.md` records the CMS palette (`#F5F7FA`, `#293A50`, `#C63D33`, `#805D33`, `#0F766E`), Inter/Manrope-style typography, 12-pixel root radius, and soft shadows. The original Workflow reference in `docs/handover/BRANDEX-WORKFLOW-DESIGN-SYSTEM.md` records warm cream `#F0E8D0`, near-black `#0C0C0C`, burnt orange `#C94A00`, Bebas Neue/Space Grotesk/DM Mono, outlined components, and hard shadows. `src/pages/ApprovalPage.tsx` follows the CMS-side implementation rather than matching all original Workflow patterns. The discrepancy is documented; no redesign is authorized.

**Recommended action:** Preserve the existing Brandex identity. Seek owner review before any broad palette, typography, component, or navigation changes.

#### C2. Approval dialog viewport behavior needs browser verification — Medium

**PARTIALLY COMPLETE**

The approval modal in `src/pages/ApprovalPage.tsx` has no evident maximum-height and internal-scroll constraint in the inspected source around lines 213–214. Source inspection cannot establish actual mobile overflow behavior.

**Recommended action:** Verify at small viewport sizes and long-content states before release; correct only if the behavior is reproduced.

### D. Workflow integration

#### D1. Evidence, service, and legal deadlines have data-model separation, but UI workflows are incomplete — PARTIALLY COMPLETE

`202612120001_brandex_integration_distinctions.sql` separates preliminary evidence, official copy, document events, and legal-service events. The validation trigger in migration 002 requires evidence, recipient, delivery method, verifier, and an official-source assessment for legally served events. However, `src/components/CaseLegalEventsSection.tsx` provides a legal-service entry path but not complete dispatch and physical-receipt entry flows, and evidence references/metadata do not amount to file upload. Its service-evidence choices are not filtered to verified evidence, so submission may be rejected by the database.

**Recommended action:** Complete the distinct dispatch/receipt UI and evidence-storage workflow in a separately approved implementation task. Preserve early acknowledgement versus physical receipt.

#### D2. Opposition holds block normal status progression, but not every business mutation — PARTIALLY COMPLETE

The hold trigger blocks changes to `status` or `sub_status` while a hold is active, and reliable opposition information can create a hold. The direct Demand Note update path in finding A4 does not modify those fields and can bypass this protection. The unverified-report-versus-legal-deadline distinction is represented in the evidence and service model, but the full progression is not consistently enforced at all mutation boundaries.

#### D3. Lifecycle states are fields without complete audited actions — PARTIALLY COMPLETE

`202612120002_integration_operations.sql` adds `lifecycle_state` (`ACTIVE`, `CANCELLED`, `COMPLETED`) and `is_archived`. Stage-work completion checks inactive, stopped, and archived cases, but no complete cancel/complete/reopen/archive action set, reason capture, or lifecycle audit flow was identified. Normal workflow transitions are not shown to be gated by lifecycle state. These states must remain distinct, and permanent deletion must not be used as an alternative.

#### D4. Readiness, deadline-rule, and hold history are not fully surfaced — PARTIALLY COMPLETE

`src/components/CaseLegalEventsSection.tsx` can create payment-readiness decisions, deadline rules, and publication assessments, but saved readiness/rule history and hold-event history are not fully loaded/rendered. The deadline form requires a date/source and does not expose an explicit unresolved assessment despite schema support. `assessed_by` is null for the opposition deadline UI path noted in A2.

#### D5. Terminology is not consistently staff-facing — PARTIALLY COMPLETE

The integration adds mappings for stages and selected sub-stages, but raw stage/status values and unexplained abbreviations remain in some screens and reports. Examples include internal stage/status representations in `src/components/CaseWorkflowSection.tsx`, legacy deadline labels in `src/pages/PublicationPipelinePage.tsx`, and unresolved form/city/case-series codes. The existing terminology requirement and glossary remain authoritative; unclear expansions must go to the owner rather than be invented.

#### D6. Some required distinctions are implemented; end-to-end coverage remains partial — VERIFIED COMPLETE / PARTIALLY COMPLETE

- **VERIFIED COMPLETE:** Evidence types distinguish preliminary material from official copies; document-event types distinguish dispatch, physical receipt, and legally served events.
- **VERIFIED COMPLETE:** Legal service requires official-source-verified evidence; an unverified opposition report alone does not satisfy this service-event requirement.
- **VERIFIED COMPLETE:** Approval requests, decisions, and execution records are separate data entities; action scope is restricted to stage-work completion.
- **PARTIALLY COMPLETE:** Demand Note eligibility, acknowledgement, and physical receipt are not enforced as distinct validated states by the direct flag/date update path.
- **PARTIALLY COMPLETE:** Stage-work and finance are joined in one execution RPC, rather than charge posting following authorized confirmation of actual completed work.
- **PARTIALLY COMPLETE:** `STOPPED`, `CANCELLED`, `COMPLETED`, and archive are represented separately in fields, but lifecycle transitions and audit actions are incomplete.
- **MISSING:** No permanent deletion of cases, financial records, or audit history is not currently guaranteed.

## Validation and limitations

This audit was based on repository source, migration definitions, existing tests, and design documentation. It did not apply migrations to a live database, access production data, deploy, or perform a browser acceptance run. The PGlite test suite applies migrations in sorted order; test coverage does not establish production RLS behavior or cover every cross-record mismatch and bypass described above.

Audit-run command results:

| Check | Result |
|---|---|
| `npm run lint` | PASS (`tsc --noEmit`) |
| `npm test` | Initial default run: 232 passed, 2 timed out at Vitest's 5-second default. `npm test -- --testTimeout=120000`: PASS, 234 tests across 10 files. |
| `npm run build` | PASS; Vite reported the existing large-chunk advisory. |
| `git diff --check` | PASS. |

Dependencies were absent from the handover checkout, so declared packages were installed locally without changing manifests or lockfiles. The timeout-adjusted test run passed without changing test code or configuration.

After the independent evidence/document-event UI continuation:

| Check | Result |
|---|---|
| `npm run lint` | PASS (`tsc --noEmit`) |
| PGlite database suite | PASS, 16 tests |
| Remaining unit suite | PASS, 218 tests |
| `npm run build` | PASS; existing large-chunk advisory |
| `git diff --check` | PASS |

The five owner-deferred findings remain known limitations and are not marked resolved.

## Next recommended implementation task

Continue independent development and disposable user-flow testing for evidence, document receipt, deadlines, opposition holds, readiness, Approval Panel usability, and existing integrated modules. The owner-deferred deletion protection, stage-work/Ledger separation, role mapping, publication/Demand Note gates, and remaining legal-rule decisions require practical application feedback and must not be guessed or marked resolved. When implementation needs a deferred decision, stop and document the exact dependency rather than inventing it.
