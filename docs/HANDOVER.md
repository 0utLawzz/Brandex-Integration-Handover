# Brandex Integration Handover

## Snapshot

- **Foundation:** Brandex Database CMS, integrating the Brandex Data-Sheet, Workflow/Publication, and Client Ledger surfaces.
- **Development branch:** `integration/shared-modules-development`.
- **Intended destination:** private repository `0utLawzz/Brandex-Integration-Handover`.
- **Handover status:** the private repository was created and the integration snapshot was pushed successfully.
- **Verified handover commit:** `e81f1e78de606e6d418b8d57d31c2795338ed91b`.
- **Continuation status:** this is the designated development continuation workspace on `integration/shared-modules-development`, not a production deployment. Current audit documentation changes are local and uncommitted.
- **Production impact:** none. No production code, deployment, database, or historical data was changed.

## What is included

This repository snapshot contains the full CMS source tree at the completed integration state, including the 17 previously reported integration changes:

- Shared application route and navigation for the Boss Approval Panel.
- Case evidence, physical receipt, service, deadline, opposition-hold, and payment-readiness UI.
- Stage-work completion UI and approval request/decision/execution flow.
- Human-readable terminology mappings and tests.
- Forward-only integration migrations and PGlite regression tests.
- Brandex Workflow design-system reference.
- Updated root `Progress.md`.

The root `PROJECT-STATUS.md` and `docs/HANDOVER.md` describe the current handover state. `docs/handover/` contains preserved copies of the original consolidation plan, fresh database design, terminology glossary, design-system investigation, and integration project log. These are copies; the session originals remain separate.

## Database and authorization boundaries

The migrations are source artifacts only. They were tested using the repository's PGlite test setup but were not applied to any live or production Supabase project. Do not apply them to production as part of this handover.

The approval implementation is limited to the `stage_work_completion` action and checks approval, identity snapshots, and case version. It uses the repository's existing `admin` role; the Owner/Operator/Boss role model is unresolved. The audit found that execution calls stage-work completion, which can create the Ledger charge in the same operation, and that the UI supplies no step-up authentication evidence. These are documented deviations from the required separation of approval, execution, and financial posting; do not infer that the current implementation meets those requirements.

Stage-work completion does not advance legal workflow. A Ledger charge is currently created during approved execution when the linked case has a positive agreed fee for that stage. Agent Payables remain separate from client Ledger charges. The charge timing must be corrected only in a separately authorized development task.

## Verification

The integration snapshot previously passed:

| Check | Result |
|---|---|
| `npm run lint` | Pass |
| `npm test` | 234 tests passed; 10 test files |
| `npm run build` | Pass; large-chunk advisory reported |
| `git diff --check` | Pass |

These are local automated checks from before the resumed audit documentation edits, not a live database, production, deployment, or end-to-end browser-flow verification. Current audit-run checks are recorded in [PROJECT-STATUS.md](../PROJECT-STATUS.md) and [the resumed audit report](handover/RESUMED-AUDIT-REPORT.md).

## Unresolved owner decisions

- Authoritative statutory publication and opposition response periods, sources, and how they are verified.
- Acceptable evidence and proof requirements for legal service.
- Applicable extension form and its legal terminology.
- Formal expansions and meaning for unresolved form, city, case-series, and other business codes.
- Demand Note acknowledgement and payment-readiness rules, including whether prior calendar periods are operational reminders only.
- Mapping of Owner, Operator, and Boss to existing application roles and approval permissions.

The implementation must keep these items configurable or unresolved until the owner confirms them; it must not invent legal values or silently rename business terminology.

## Handover sequence

1. The private destination and pushed branch have been verified; continue work from `integration/shared-modules-development`.
2. Review the resumed audit report and owner decisions before making substantive code or permission changes.
3. Keep deployment, production migration, historical import, and cutover under separate approvals.

See [`PROJECT-STATUS.md`](../PROJECT-STATUS.md) for current status and next actions.
