# Brandex Owner Decisions Required

This register records decisions that the implementation must not guess. No business, legal, authentication, or permission decision is being made by this audit.

**Owner-deferral status (13 December 2026):** The owner has deferred final decisions on permanent deletion protection, stage-work/Ledger separation, Owner/Operator/Boss role mapping, publication/Demand Note legal gates, and remaining deadline/evidence/service rules until practical application testing. These remain open and must not be reported as resolved or inferred during implementation.

## Permissions and approval

1. **Owner / Operator / Boss role mapping — OWNER DECISION REQUIRED.** Which existing staff role may create requests, approve/reject, execute approved work, confirm actual completion, and post a charge? Is the Boss intended to be a read-only approval/instruction panel user or a CMS operator? The current application only resolves Admin and Viewer.
2. **Separation of duties — OWNER DECISION REQUIRED.** May the requester, approver, executor, completion confirmer, and financial poster be the same person? What reason and audit evidence are required for an exception?
3. **Step-up authentication — OWNER DECISION REQUIRED.** Must approvals or other sensitive actions require recent reauthentication/MFA beyond case-identity confirmation?

## Workflow and evidence

4. **Early evidence and physical receipt — OWNER DECISION REQUIRED.** Confirm the staff-facing names and required proof for preliminary images/references, official copies, official dispatch, and physical receipt. These must stay separate; the system must not treat early acknowledgement as receipt.
5. **Opposition information and response clock — OWNER DECISION REQUIRED.** Confirm what makes information reliable enough to place a workflow hold, who may release the hold, and what verified legal-service evidence starts any legal response assessment. An unverified report must not start a deadline.
6. **Opposition dates — OWNER DECISION REQUIRED.** Confirm the definitions and source records for opposition filing date, notice receipt date, and legally effective service/delivery date. These must remain separate fields/events.
7. **Demand Note process — OWNER DECISION REQUIRED.** Define eligibility, acknowledgement, physical receipt, evidence, and permitted correction/undo actions as separate events. Confirm the verified publication assessment needed before eligibility or reminders.
8. **Publication and legal deadlines — OWNER DECISION REQUIRED.** Provide authoritative source, legal meaning, start event, counting convention, jurisdiction, and any approved operational reminder rule for each period. No statutory duration should be inferred.
9. **Extension forms and terminology — OWNER DECISION REQUIRED.** Confirm the exact legal form names and meanings for TM-56/TM-57 and other unresolved forms. No code expansion or statutory form should be invented.
10. **Staff glossary — OWNER DECISION REQUIRED.** Confirm full names and meanings for unresolved stage/sub-stage labels, lifecycle terms, financial labels, city identifiers, case-series identifiers, and any other short codes. Existing repository definitions remain the source of truth unless the owner corrects them.

## Lifecycle, finance, and retention

11. **Lifecycle transition rules — OWNER DECISION REQUIRED.** Define who may mark a case STOPPED, CANCELLED, COMPLETED, or ARCHIVED; required reason/evidence; allowed progression after each state; and whether/how a state can be reopened. Keep these as distinct states.
12. **Work completion and financial posting — OWNER DECISION REQUIRED.** Confirm the authorized evidence and actor that establish actual completed stage work, and who may then post its charge. Required rule: approval is not execution, and execution alone is not a charge; financial posting follows authorized confirmation of actual completed work.
13. **Deletion and retention — OWNER DECISION REQUIRED.** Confirm the retention period and non-destructive correction/archive process for cases, financial records, approvals, and audit history. Permanent deletion must not be used for these records.

## Design and verification

14. **Design direction — OWNER DECISION REQUIRED before broad visual changes.** Should the consolidated CMS retain its current shade-palette design while selectively aligning with the original Workflow reference, or should a future reviewed proposal unify the system more broadly? No redesign is included in this audit.
15. **Evidence file handling — OWNER DECISION REQUIRED.** Confirm accepted file types, access scope, retention, and whether evidence files should be stored in a private application bucket. Existing metadata references are not equivalent to an uploaded and linked file.
16. **Migration recovery approach — OWNER DECISION REQUIRED before live application.** Confirm approved backup/restore expectations and operational owner for forward corrections, since the two integration migrations have no down migration. No migration is applied by this audit.

## Review gate

The owner has directed that permanent case deletion protection, stage-work/Ledger separation, final role mapping, publication/Demand Note legal gates, and remaining deadline/evidence/service-rule decisions be deferred until practical application testing provides feedback. These remain unresolved known limitations. Continue independent integration, setup, and testing work; if a task directly depends on one of these decisions, record the dependency and do not guess. Revisit the deferred items after test feedback.
