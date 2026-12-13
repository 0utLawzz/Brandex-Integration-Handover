# Brandex Integration Handover

## Snapshot

- **Foundation:** Brandex Database CMS, integrating the Brandex Data-Sheet, Workflow/Publication, and Client Ledger surfaces.
- **Development branch:** `integration/shared-modules-development`.
- **Intended destination:** private repository `0utLawzz/Brandex-Integration-Handover`.
- **Snapshot status:** prepared locally; repository creation and push are not complete because GitHub denied repository-creation permissions.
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

The approval implementation is intentionally limited to the `stage_work_completion` action. It requires a prior approval, exact identity snapshots, a current case version, and a distinct execution record; the same-user exception requires a reason. The current implementation uses the repository's existing `admin` role pending owner review. Do not infer that this resolves the planned Owner/Operator/Boss role model.

Stage-work completion does not advance legal workflow. A Ledger charge is created only when the approved linked case has an agreed fee for that stage. Agent Payables remain separate from client Ledger charges.

## Verification

The final integration code snapshot passed:

| Check | Result |
|---|---|
| `npm run lint` | Pass |
| `npm test` | 234 tests passed; 10 test files |
| `npm run build` | Pass; large-chunk advisory reported |
| `git diff --check` | Pass |

These are local automated checks, not a live database, production, deployment, or end-to-end browser-flow verification.

## Unresolved owner decisions

- Authoritative statutory publication and opposition response periods, sources, and how they are verified.
- Acceptable evidence and proof requirements for legal service.
- Applicable extension form and its legal terminology.
- Formal expansions and meaning for unresolved form, city, case-series, and other business codes.
- Demand Note acknowledgement and payment-readiness rules, including whether prior calendar periods are operational reminders only.
- Mapping of Owner, Operator, and Boss to existing application roles and approval permissions.

The implementation must keep these items configurable or unresolved until the owner confirms them; it must not invent legal values or silently rename business terminology.

## Handover sequence

1. Resolve repository permissions and create the destination as **private**.
2. Push the prepared branch under the same name and verify the remote branch and files.
3. Review owner decisions before expanding the approval action allowlist or applying migrations.
4. Treat deployment, production migration, historical import, and cutover as separate approvals.

See [`PROJECT-STATUS.md`](../PROJECT-STATUS.md) for the current access blocker and recommended next action.
