# Fresh Shared Brandex Database — Design Draft

**Status:** Design for owner review; not implemented.  
**Scope:** New empty Supabase project for Brandex-Database-CMS as the code foundation. No historical records are imported. Existing projects and databases remain untouched. This design must be reviewed before module integration.

**Terminology:** Staff-facing labels must use complete, meaningful names. Internal codes may be retained only with a documented mapping. See the [Brandex Work CMS Terminology Glossary](terminology-glossary.md) for existing stage/status labels, merge-template tags, technical abbreviations, source conflicts, and owner clarifications. The glossary and this design are planning artifacts; no source repository documentation or implementation has been changed.

## 1. Target invariants

- One private, single-organization system; no public sign-up, tenant framework, or public data access.
- One canonical client and trademark/case record shared by Data-Sheet, Workflow, and Ledger. Ledger-specific accounts, fee agreements, and transactions extend those records rather than creating duplicate clients or cases.
- Keep legal filing status, document/workflow status, lifecycle state, and archive state independent.
- Keep preliminary information/evidence, official document dispatch, physical receipt, and legally effective service as separate recorded events. An early image or reference is never silently treated as a hard-copy receipt or legal service.
- Reliable opposition information raises a workflow hold immediately, even before an official notice arrives. An unverified screenshot can be retained as evidence but cannot start a legal response deadline.
- Do not hardcode statutory publication, opposition-response, or extension periods or assume an extension-form number. Store the applicable rule/source, service evidence, verified deadline, and decision history.
- If internal office reminders are retained, store them separately from legally calculated deadlines and label them as operational reminders, never statutory deadlines.
- Financial entries are authoritative and append-only. Balances and stage-paid status are derived from ledger entries and allocations, never cached case flags.
- A stage fee is created only by an authorized, explicit stage-work-completion action. Approval does not execute work or create a charge.
- Stage-work completion records when work was actually performed; it is not gated on reaching a stage's final legal sub-stage and does not itself advance legal workflow.
- Early Demand Note acknowledgment evidence may support an explicit payment-process readiness decision before a hard copy arrives; evidence/readiness does not itself create a charge, receipt, or government payment.
- STOPPED, CANCELLED, COMPLETED, and ARCHIVED each block future stage charges, but remain distinct. Reopening CANCELLED/COMPLETED requires an authorized, reasoned REOPEN action; it does not recreate charges. STOPPED remains the existing terminal legal-workflow status.
- No physical delete of clients/cases with related history. Archive is soft; files, workflow history, financial records, and audit events remain.
- Supabase service-role credentials and Google Apps Script secrets are server-only. Browser access uses Supabase Auth and the publishable key with RLS.

## 2. Logical relationships

```text
auth.users ── profiles
                  │ actor on all secured events
clients ──< trademarks >── case_series
   │             ├──< legal_workflow_events
   │             ├──< document_workflow_events
   │             ├──< case_evidence ──< case_evidence_verification_events
   │             │        └──────────< case_document_events
   │             ├──< oppositions ──< opposition_events
   │             │                   ├──< opposition_deadline_assessments
   │             │                   └──< opposition_extension_events
   │             ├──< publication_period_assessments
   │             ├──< case_operational_reminders
   │             ├──< case_workflow_hold_events
   │             ├──< case_payment_readiness_events
   │             ├──< case_ownership_transfers
   │             ├──< case_documents
   │             ├──< case_drive_folders
   │             ├──< document_generation_jobs
   │             ├──< case_lifecycle_events / case_archive_events
   │             └──< stage_work_completions ── ledger_entries
   └── 1:1 client_ledger_accounts ──< fee_schedule_versions
                                      ├──< ledger_entries
                                      └──< ledger_allocations >── ledger_entries

approval_requests ──< approval_decisions
        └───────────< approval_execution_events
audit_events references all important entity IDs without owning/deleting them
```

`trademarks` is the canonical case table name for continuity with the CMS codebase. “Case” in the remainder of this document refers to a row in `trademarks`.

## 3. Tables and key columns

| Table | Purpose and important columns |
|---|---|
| `profiles` | `user_id` foreign key to `auth.users`, `display_name`, `role`, `is_active`, timestamps. Role changes are owner-controlled; users cannot self-elevate. |
| `client_series` | Ledger grouping/code prefix, name, ordering, active flag. Separate from case/application series. |
| `clients` | Canonical identity: Universally Unique Identifier (UUID) `id`, unique `client_code`, name/legal name, client prefix, client-series foreign key, contact/address fields, active/archive metadata, creator/updater and timestamps/version. Ledger and Workflow do not keep separate client identities. |
| `case_series` | Case/application series code (for example A/X/N), display metadata and active flag. Separate from Ledger client series. |
| `trademarks` | Canonical case: client foreign key; case series, case number, and reference fields; Trademark Number plus generated digits-only normalized value; application serial, mark/folder, class number/description, application type/name, applicant/father name, applicant identity-card number (existing `CNIC` field; formal expansion requires owner confirmation), address, trading-as, usage year, consultant name/address, and issue/expiry/filing dates; registry form identifiers TM5/TM6/TM11/TM16/TM56; agent, journal/publication, Demand Note, opposition, and certificate fields; legal workflow status/sub-stage; independent document-workflow status, tracking/dispatch/delivery fields; lifecycle state and separate archive flag; creator/updater and version. Do not store stage-paid booleans. Restrict changes to legal identifiers and require audited correction where needed. |
| `legal_workflow_events` | Append-only legal status transitions with case, old/new stage and sub-stage, actor, time, reason, and request ID. Includes STOPPED reason/history; no event deletion. |
| `document_workflow_events` | Append-only In Review → Approved/Rejected → Dispatched → Delivered transitions, required dispatch/delivery metadata (dispatch date and tracking ID/note; delivery date, recipient and receipt), actor/time and audit reason. This process is not the legal filing stage. |
| `case_evidence` | Immutable evidence register for preliminary information and documents: case, optional opposition, evidence kind, source, source reference, time received by the office, claimed event date (if known), private file/document reference, and creator/time. Evidence classification is distinct from a legal status, physical receipt, or service event. |
| `case_evidence_verification_events` | Append-only evidence assessments (`unverified`, `reliable_information`, `official_source_verified`, or rejected), with reason, verifier/time, and any supporting reference. A verified official source is not automatically proof of legal service; service remains a separate event. |
| `case_document_events` | Append-only incoming-document milestones linked to a case, optional opposition, evidence record, and referenced file, with a document type and event type: notice/document prepared, officially dispatched, physically received by the office, physically received by the applicant, or legally served. Record actual event date/time, time recorded, recipient/party, delivery method, tracking/reference, verifier, and actor. The legally relevant service date is set only for a separately verified service event; physical receipt does not imply legal service. |
| `publication_period_assessments` | Versioned or individually recorded assessment of the applicable publication/opposition period: publication date, rule/source reference, assessed end date (nullable until verified), assessment state (`unresolved`, `verified`, or `superseded`), outcome, verifier/time, and supporting evidence. No statutory duration is hardcoded; the existing internal counter is not treated as law. |
| `case_operational_reminders` | Optional non-statutory office reminders linked to a case/event, with reminder purpose, owner-approved rule/version, target date, state (`Open`, `Completed`, or `Reminder Cancelled`), actor/time, and completion/cancellation reason. No interval is preloaded as a legal rule; existing internal counters are retained only if the owner approves them as reminders. |
| `oppositions` | One opposition matter per case/opponent where known: reported/confirmed filing date and source, current operational summary derived from its events, current next action, and links to relevant evidence and official notice. Hold state is derived from hold events. An early alert and an official notice/service event remain distinct; no fixed linear status sequence is imposed. |
| `opposition_events` | Append-only opposition timeline: early information received, filing date confirmed, notice copy prepared/dispatched, copy received by office/applicant, service verified, reply prepared/submitted, and next-action update. Each event records event time and record time and links to its evidence and/or document event where applicable. The timeline, not a separate invented legal-stage sequence, is authoritative. |
| `opposition_deadline_assessments` | Append-only legal response-deadline assessments linked by `service_event_id` to a verified legal-service event: service date, deadline type, optional due date, assessment state (`unresolved`, `verified`, or `superseded`), legal basis/source, calculation or manual determination notes, and verifier/time. Filing date and early evidence cannot be used as the service-date trigger. |
| `opposition_extension_events` | Separate extension request and decision history: request date, exact form identifier if verified, evidence, decision and date, decision source, revised deadline assessment, and actor/time. Do not assume a form number or fixed extension period. |
| `case_workflow_hold_events` | Append-only hold/release events with hold identifier, case, linked opposition/evidence, scope, reason, event time, actor, and release reason. A reliable opposition alert creates an active hold on normal legal progression and Demand Note issuance before hard-copy arrival; an unverified report alone does not. Current hold state is derived from each hold's latest event. |
| `case_payment_readiness_events` | Explicit readiness decisions (`Ready`, `Not Ready`, or `Needs Review`) for a case/stage, including supporting evidence, actor/time, and reason. A verified early Demand Note acknowledgment may support readiness for payment processing without a physical copy; this event is not a ledger charge, receipt, or government payment. |
| `case_ownership_transfers` | Immutable case transfer from one canonical client to another; previous/new client IDs, reason, actor/time, ledger reconciliation references and approval/execution IDs. Case identity and financial history are preserved. |
| `client_archive_events` | Append-only archive/unarchive events for client accounts; financial history remains available and is never deleted. |
| `agents` | Agent directory and active status. |
| `agent_payables` | Separate agent fees/payables linked to case, agent, and accepted workflow event; unique source event prevents duplicate payable. Never included in client ledger balances. |
| `agent_payment_entries` | Partial/full payments against agent payables, actor/time and audit metadata. |
| `case_documents` | Case file metadata: category, name, Multipurpose Internet Mail Extensions (MIME) media type, size/hash, private Storage path or Drive file identifier (exactly one storage source), created by/time, and soft-void/audit metadata. Early screenshots, official copies, and other evidence are privately retained and referenced from `case_evidence`. Enforce Workflow limits of at most 10 attachments, 4 mebibytes (MiB) each and 8 MiB total per request, plus current CMS bucket limits. No public file addresses. |
| `case_drive_folders` | Case folder destinations by purpose (selected/configured versus generated, documents, logo); validated Drive folder ID, validation/selection actor/time. Preserve a selected folder when generated output is recorded. |
| `client_drive_folders` | Client-level Drive destinations and validation history; separate from case-generated folders. |
| `document_generation_jobs` | Idempotent request/job state, case and case-version reference, requester/time, output document IDs, status/error summary. Never store credentials; avoid logging CNIC or full sensitive payloads. |
| `client_ledger_accounts` | Exactly one financial account per canonical client; account status and creator/time. No independent Ledger client identity. Opening balances, if allowed, are transactions—not mutable account fields. |
| `fee_schedule_versions` | Versioned agreed fee schedule for a client account, effective date range, currency, author/approval metadata. A charge snapshots the schedule version and fee amount so later edits do not rewrite history. |
| `client_stage_fees` | One fee per legal stage (four stages in total; internal codes S1–S4); non-negative amount and currency. A zero fee creates no charge and does not make a stage paid. |
| `stage_work_completions` | One durable completion event per case/stage, request identifier (Universally Unique Identifier), `performed_by`, `performed_at`, reason/notes, selected fee-schedule version and amount snapshot, optional unique generated charge identifier. Created atomically with the charge when the fee is greater than zero. |
| `ledger_entries` | Append-only client financial events: charge, receipt, refund, waiver, adjustment, reversal, and (if approved) opening balance. Each row has account, optional case, stage where applicable, positive amount, direction by type, a currency code pending owner confirmation, database-generated receipt number for receipts, idempotency key, actor/time, reason and optional `reverses_entry_id` / source-work-event reference. |
| `ledger_allocations` | Explicitly allocates receipt/credit amounts to one or more charge entries; records amount and actor/time. Remote Procedure Calls (RPCs) lock affected rows and reject cross-account or over-balance allocations. Refund/reversal links to the original event and allocation. |
| `case_lifecycle_events` | Immutable CANCELLED, COMPLETED, and REOPEN events with previous/new lifecycle state, mandatory reason, actor/time, and request ID. STOPPED is not a lifecycle value. |
| `case_archive_events` | Immutable archive/unarchive events and actor/time/reason. `trademarks.is_archived` is a separate soft flag; archival does not change lifecycle or legal status. |
| `approval_requests` | Original instruction, requested action and reason, requester/time, request origin (`operator_request` or `owner_instruction`), case/client identifiers and exact Client Code/Trademark Number snapshots, current case version, sanitized proposed parameters, and request status. An owner may issue an instruction for an operator to execute; an operator may submit a request for owner approval. Only a fixed action allowlist; no arbitrary database-command or patch payload. |
| `approval_decisions` | One final approve/reject decision per request; decision/reason, approver/time, explicitly confirmed Client Code and TM, and step-up-auth evidence. Rejection never changes domain records. |
| `approval_execution_events` | Separate execution start/result events, executor/time, result summary, and linked business event. Only approved requests can execute; retries are idempotent and do not silently repeat external actions. Same-person approval/execution is separately timestamped and identified as the owner exception. |
| `audit_events` | Append-only audit index for client/case/workflow/document/lifecycle/ledger/approval/configuration changes: entity, action, actor, time, reason, request/correlation identifier, and carefully limited before/after fields. Do not duplicate sensitive values such as the applicant identity-card number into generic JavaScript Object Notation (JSON) audit data. |
| `import_runs` | Comma-Separated Values (CSV) import fingerprint, requester/time, validated row counts, outcome and errors summary. Do not retain raw client payloads unless separately approved. |
| `sheet_sync_outbox` | Optional asynchronous Google Sheets mirror queue, with action, case ID, bounded/redacted payload, retry state and timestamps. Supabase remains the only operational source of truth. |
| `workspace_settings`, `branding_settings` | Private app settings and branding, owner-managed and audited. No secrets in these tables unless specifically designed for server-only encryption. |

### 3.1 Entity ownership

- `clients` and `trademarks` are the only client/case master records.
- `client_ledger_accounts` and fee schedules are financial extensions keyed to the canonical client. Ledger transactions use those same client and case IDs.
- `case_documents` is the metadata index. Binary documents live in a private Supabase Storage bucket or the Workflow-owned Drive locations; only the server issues short-lived access.
- Client and case transfers update canonical ownership only through an audited, approved operation. Existing ledger entries remain linked to the client account that owned them when posted; any credit/balance transfer is an explicit financial transaction.
- Google Drive integration from Brandex-Workflow remains in scope. Brandex-Drive-Parser is excluded.
- Existing Google Sheets behavior, if retained, is an asynchronous outbox mirror only; it cannot create or override financial/workflow truth.

### 3.2 Evidence, receipt, service, and workflow distinctions

- **Stage 1 application acknowledgment:** an early image, screenshot, reference number, or other preliminary proof is a `case_evidence` record. It does not assert that the original application document was physically received. Record any later office/applicant hard-copy receipt as a separate `case_document_events` record.
- **Stage 3 Demand Note (TM-11) acknowledgment:** an early image or reference-number confirmation is separate evidence. A verified evidence record may support an explicit `case_payment_readiness_events` decision before the hard copy arrives. It does not itself post a fee charge, record a receipt, or establish physical receipt.
- **Stage 4 certificate acknowledgment:** an image/reference confirming that the Demand Note has been accepted, no outstanding issue is apparent, and the certificate is being processed/printed is preliminary evidence. The later arrival of the physical registration certificate is a separate document-receipt event.
- **Publication and opposition:** after acceptance, the application may be nominated/published in the Trademark Journal, allowing interested parties to oppose. If no opposition is filed within the applicable verified period, the case may become eligible to proceed toward Demand Note processing, subject to the applicable process. A reliable opposition alert immediately holds normal progression and Demand Note issuance; it is not necessary to wait for the official copy.
- **Opposition:** reported or reliably confirmed opposition information, the filing date, official notice preparation/dispatch, office/applicant hard-copy receipt, legal service, reply activity, and any extension request/decision are separately timestamped and evidence-linked. The opposition hold is separate from the legal stage value.
- **Legal response deadline:** only an explicitly verified legal-service/delivery event can be the basis for the response-deadline assessment. Early screenshots, preliminary acknowledgments, office receipt dates, or the opposition filing date must not silently become the service date.
- Existing `document_workflow_events` describe the outgoing document-generation/review/dispatch/delivery workflow. They do not represent inbound official-paper receipt or legal service.

## 4. Constraints and indexes

### Referential and deletion rules

- Client → case and client → ledger-account FKs use `ON DELETE RESTRICT`; cases with financial/document/history references cannot be physically deleted.
- Case ownership transfer records require distinct previous/new client identifiers and a reason; the database operation locks the case and both accounts, checks normalized Trademark Number uniqueness, and records the balance treatment before changing ownership.
- Financial entries, allocations, approvals, lifecycle events, and audit events are append-only and never cascade-delete.
- Evidence records, evidence assessments, physical-document events, legal-service events, opposition events, deadline assessments, and holds are retained as history. Corrections append a superseding/correction event rather than rewriting the original evidence or date.
- Case files and Drive references are retained on archive/cancel/complete/reopen. Physical storage deletion is a separately authorized retention operation, not a case edit.
- `profiles.user_id` references Auth users; audit actor IDs are nullable on account removal so historical events remain.

### Identity and workflow

- `clients.client_code` is `NOT NULL` and globally unique. Its format and mutability remain open for owner decision.
- `trademarks.tm_number_normalized` is generated from digits-only input and uniquely indexed when non-null; preserve the exact supplied legal identifier in `tm_number`.
- `trademarks.client_id` and active case-series references are mandatory. Case number remains text to preserve leading zeros.
- Legal stage and sub-stage are constrained to the existing directed transitions. STOPPED requires a reason and remains terminal. Document workflow is separately constrained; Rejected cannot dispatch, Dispatch requires date plus tracking identifier/note, Delivered requires date, recipient and receipt.
- Early acknowledgment evidence never implies that the official hard copy was physically received. Physical office receipt, applicant receipt, official dispatch, and legal service are separate event types with their own dates, recipients, and evidence.
- A physical-receipt event requires the actual receipt date and recipient. A legal-service event additionally requires the legally relevant service/delivery date, valid recipient, delivery method, and verified supporting evidence. The time a record is entered is stored separately from the event/service date.
- A reliably confirmed opposition raises an active case workflow hold immediately, including before an official notice or hard copy arrives. The hold blocks normal legal progression and Demand Note issuance. An unverified report may be recorded and reviewed, but is not official service and cannot start a response deadline.
- The authorized operation that verifies opposition information as reliable and raises the corresponding workflow hold records both append-only events atomically. Releasing the hold is a separate authorized operation with evidence and reason.
- Evidence verification and hold creation are idempotent and lock the canonical case; legal-transition operations use the same case lock and reject progress while any applicable opposition hold is active.
- The opposition filing date, date a notice is prepared or dispatched, office/applicant physical-receipt date, and legally relevant service/delivery date are distinct. A response deadline can be assessed only against a verified legal-service event and a documented legal source.
- Applicable publication periods, response deadlines, and extension periods/forms are not hardcoded as statutory rules. Record the approved rule/source and verified due-date assessment; until verified, mark the deadline unresolved rather than infer one from an internal counter or screenshot. Extension requests and decisions are separate events; do not assume TM-56 or TM-57.
- Existing one-, two-, and 25-day/month counters, if retained, are operational reminders with explicitly approved sources and labels. They must not be presented as statutory periods or substituted for the verified legal-service-based response deadline.
- A case may proceed from publication toward Demand Note processing only after the applicable publication-period assessment is verified and no active opposition hold remains. This is an eligibility check, not an automatic legal-stage transition or document issue.
- The Stage 3 Demand Note acknowledgment (TM-11) may be recorded as preliminary evidence and may support a separate explicit payment-readiness decision before physical receipt. Readiness does not create a charge or receipt; all financial entries follow the independent Ledger rules.
- Legal progression Remote Procedure Calls reject transitions that conflict with an active workflow hold. Releasing a hold requires a separate authorized, reasoned event; recording a service date does not automatically clear the hold. A hold is not a legal status such as STOPPED and does not by itself rewrite the case's legal stage.
- Lifecycle values are only `ACTIVE`, `CANCELLED`, `COMPLETED`; archive is a separate boolean/timestamp. Lifecycle changes use dedicated Remote Procedure Calls (RPCs), require reasons, and append events. REOPEN only changes CANCELLED/COMPLETED to ACTIVE; it never reopens STOPPED or creates a charge.
- Lifecycle, archive, and work-completion RPCs lock the case row and reject new charges for STOPPED, CANCELLED, COMPLETED, or archived cases.

### Financial

- Monetary values use `numeric(14,2)`, positive amounts, and a currency code. PKR is currently only a proposal: the existing Ledger requirements use `Rs`/`Rs.` without defining the currency code. Confirm the currency and staff-facing format before schema approval; transaction type determines debit/credit direction.
- A fee schedule alone creates no entry. `complete_stage_work(case_id, stage, request_id, reason)` is the sole supported path for an automatic stage charge. It must atomically validate role, case state, stage eligibility, schedule, cap, duplicate event, and idempotency before writing completion + charge. Completion is not gated on a terminal sub-stage; it records work actually performed and does not advance legal workflow.
- Unique `(case_id, stage)` on stage-work completion and a partial unique constraint on stage charge prevent repeat/retry duplicates. One charge cannot exceed the agreed stage fee. Existing entries are not changed when state or schedule changes.
- Receipts use a database sequence and unique `receipt_number`; caller-supplied receipt numbers are ignored. Unique idempotency key protects receipt and work-completion retries.
- Receipt allocations cannot exceed the receipt total or active charge balance. Each allocation must reference the same client account. Partial receipts are valid.
- Refunds, reversals, waivers, and adjustments are new linked entries with mandatory reason and actor; never delete or rewrite the original entry. Corrections do not reset the one-charge-per-case/stage invariant.
- Stage payment status is exposed through a database view or Remote Procedure Call (RPC) derived from due charges less valid allocations. `paid = true` only when due is greater than zero and valid receipts cover it. No matching charge means unpaid; cached `stage1_paid` … `stage4_paid` columns are not authoritative and should not be part of the target schema.
- Stage 1 payment gates entry to Stage 2; Stage 2 payment gates entry to Stage 3; Stage 3 payment gates entry to Stage 4. Stage 4 payment remains optional. Stage 2 payment does not gate agent assignment. A payment does not itself advance legal or document workflow.

### Suggested indexes

- Unique `clients(client_code)`; `client_series(code)`; `case_series(code)`.
- Unique partial `trademarks(tm_number_normalized)` where normalized number is non-null.
- `trademarks(client_id, updated_at DESC)`, `(status, sub_status, updated_at DESC)`, `(document_status, updated_at DESC)`, and `case_series_id, case_number`.
- Case history/document indexes `(case_id, occurred_at DESC)` and `(case_id, category, created_at DESC)`.
- `case_drive_folders(case_id, purpose)` and unique provider folder IDs where required.
- `case_ownership_transfers(case_id, occurred_at DESC)`, `(from_client_id, occurred_at DESC)`, and `(to_client_id, occurred_at DESC)`.
- `case_evidence(case_id, received_at DESC)`, `(case_id, evidence_kind)`.
- `case_evidence_verification_events(evidence_id, occurred_at DESC)`.
- `case_document_events(case_id, event_type, occurred_at DESC)`, `(document_type, occurred_at DESC)`.
- `oppositions(case_id)`; `opposition_events(opposition_id, occurred_at DESC)`.
- `opposition_deadline_assessments(opposition_id, due_date)`; `opposition_extension_events(opposition_id, requested_at DESC)`.
- `publication_period_assessments(case_id, assessed_end_date DESC)`, `case_operational_reminders(case_id, target_date, state)`, and `case_workflow_hold_events(case_id, hold_id, occurred_at DESC)`.
- `case_payment_readiness_events(case_id, stage, occurred_at DESC)`.
- `stage_work_completions(case_id, stage)` unique; unique idempotency key and unique `charge_entry_id`.
- `ledger_entries(account_id, occurred_at DESC)`, `(case_id, stage, entry_type)`, unique partial receipt number, unique idempotency key, and unique partial charge `(case_id, stage)`.
- `ledger_allocations(charge_entry_id)` and `(payment_entry_id)`.
- `approval_requests(status, requested_at DESC)`, `(case_id, requested_at DESC)`; unique request idempotency key; decisions unique by request.
- `audit_events(entity_type, entity_id, occurred_at DESC)` and `(actor_id, occurred_at DESC)`.
- `sheet_sync_outbox(state, created_at)` for pending/failed retries.

## 5. Authorization, Row-Level Security (RLS), and server operations

### Minimal private roles

| Role | Read | Approve/reject | Operate/execute |
|---|---|---|---|
| `owner` | Relevant private cases, history, ledger summaries and requests | Yes, in the Boss Panel only | No direct case/ledger/document mutation |
| `operator` | Operational records needed for assigned work | No by default | Yes, through authorized application actions/RPCs |
| `owner_operator` | Same as owner and operator | Yes | Yes, only when explicitly provisioned; approval and execution remain separate events |
| `viewer` | Read-only access if retained from the current CMS role model | No | No |

- No anonymous policies; Supabase Auth self-sign-up disabled; users are invited and role-assigned by the owner.
- RLS enabled and default-deny on all exposed tables. The `profiles` table cannot be edited by its subject to grant permissions.
- Owner receives SELECT plus narrowly scoped approve/reject function access, not domain-table write policies. Operator writes use narrow RPCs or authenticated Vercel functions, not unrestricted table updates.
- `owner_operator` is a single explicit exception role. The same user doing both steps must produce a decision event and a separate execution event with separate timestamps. The User Interface (UI) and Application Programming Interface (API) must never turn approval into execution.
- Viewer is read-only. No role has direct SQL access from the browser; no `service_role` key is exposed client-side.
- Security-definer functions use fixed `search_path`, verify `auth.uid()` and the role, validate expected case version/identity, and have execute grants revoked from `PUBLIC`/`anon`.
- Vercel functions verify the Supabase session for each request and keep Apps Script/Google credentials server-side. Preview and production secrets/projects remain isolated.
- The Boss Panel can read relevant case data/history, but only write approval decisions/execution reports. It cannot update `trademarks`, `clients`, ledger entries, or documents.

### RLS policy map

| Data group | Owner | Operator | Owner-operator | Viewer |
|---|---|---|---|---|
| Profiles and role assignments | Read own; manage allowed accounts through owner-only operation | Read own | Read own; manage through owner-only operation | Read own |
| Clients/cases and operational records | Read sanitized owner-context views; no direct writes | Read required operational fields; mutations through narrow RPCs/functions | Same read/write paths as operator plus owner panel | Read-only sanitized views if enabled |
| Evidence, document receipt/service, opposition, deadlines, reminders, and payment-readiness records | Read relevant, redacted case context; no direct writes | Read/write through audited evidence, hold, service, deadline, reminder, and readiness operations | Same scoped paths as operator and owner | Read-only sanitized views if enabled |
| Applicant identity-card number and other sensitive applicant data | Not in owner-context view; no direct read through Boss Panel | Only for authorized document/workflow actions | Same as operator when executing | Not visible |
| Ledger and account balances | Read summaries/history; no direct ledger mutation | Read; post through audited RPCs only | Same as operator | Read-only summary if enabled |
| Approval requests | Read, issue owner instructions, approve/reject through decision function | Create requests; read status; no decision permission | Same as both roles | No access unless explicitly needed |
| Execution reports | Read | Write execution event only for approved request | Write separately after own approval | No access |
| Audit events | Read | Read scoped events; insert via database triggers/RPCs only | Read/write only through same functions | No access |
| Settings and Sheet outbox | Owner-managed settings; no direct outbox writes | No secret access; outbox processing is server-only | Same restricted paths | No access |

Use security-invoker views for the boss case context and ledger summaries. Do not rely on hiding fields in the User Interface to protect sensitive columns: the owner role must not receive direct SELECT on the full case table if that exposes the applicant identity-card number. All roles are restricted to this private organization; there is no client-level tenant authorization.

## 6. Audit and approval protocol

1. An operator may create an approval request with original instruction, requested action, reason, case/client IDs, exact Client Code/TM snapshots, and expected case version. The owner may also submit an `owner_instruction` request for an operator to execute; creating that instruction does not perform it.
2. Owner reviews the relevant record/history. The UI prominently repeats Client Code and TM and requires explicit confirmation of both before a sensitive decision.
3. The owner submits one immutable approve/reject decision with reason, approver, timestamp and confirmation values. Use fresh Supabase reauthentication or Multi-Factor Authentication (MFA) if available; do not store password, token, or plaintext PIN. A custom PIN is not the default.
4. An approved request remains a request only. An operator separately performs the approved action through a typed operation. The execution event records executor, timestamp, result and linked domain event. Approval alone never changes a case, generates a document, completes work, or creates a charge.
5. If the owner also executes, explicitly record that exception in execution metadata. It is not represented as independent approval.
6. Every lifecycle, work-completion, ledger, document, workflow, evidence verification, physical receipt, legal-service confirmation, opposition hold/release, deadline assessment, operational reminder, extension request/decision, readiness decision, and approval operation produces an append-only audit event. A failed operation records failure where safe but does not produce a success-shaped domain event.

Approval action types should be a fixed allowlist (for example lifecycle change, case transfer, financial adjustment/refund, document generation, or other owner-defined sensitive actions). Which actions require approval remains an owner decision. An owner-issued instruction is stored as a request with origin `owner_instruction`; an operator-requested approval uses `operator_request`. Both require a separate operator execution event and cannot mutate domain data themselves.

## 7. Module coverage

- **Data-Sheet:** canonical clients/cases, TM lookup and normalized uniqueness, searchable/filterable records, registry/publication fields, private uploads, audit history, CSV validation/import, and optional Sheets outbox mirror.
- **Workflow:** applicant/class/mail-merge fields, legal filing sequence, separate document review/approval/rejection/dispatch/delivery sequence, case numbering, assignment and agent payables, early evidence versus physical receipt versus legal service, immediate opposition holds, source-verified publication/response deadlines and extension history, document generation, Drive destination validation, output references, and workflow history.
- **Client Ledger:** one account per client across cases, versioned stage fees, work-completion charges, partial receipts, official receipt numbers, allocation, balances/reports/export/print, adjustments/refunds/reversals, audited transfers, and separate agent accounting.
- **Boss Approval Panel:** read-only case context plus instruction/request/decision/execution records; exact identity confirmation; no direct editing or implicit execution.

## 8. Business-rule decisions and questions requiring owner review

The following decision is confirmed; other items remain open and are not encoded as final constraints until answered. Suggested defaults are included only to make review concrete.

### Confirmed

- **Stage work completion:** an authorized operator may record completion when work was actually performed, without waiting for that legal stage's final sub-stage. This event does not advance legal workflow; case-state, fee-cap, authorization, idempotency, and one-charge-per-case/stage protections still apply.
- **Early acknowledgment versus receipt:** for the application, Demand Note (TM-11), and certificate, an early image/reference is separate from physical hard-copy receipt. Record the evidence and any later office/applicant physical receipt as different events.
- **Demand Note payment readiness:** a verified early Demand Note acknowledgment may be enough to proceed with a separate payment-readiness process before the hard copy arrives. It does not itself post a ledger charge, client receipt, or government payment.
- **Opposition handling:** reliable opposition information immediately blocks normal legal progression and Demand Note issuance, even before the official copy arrives. Unverified information may be recorded but is not official service and cannot start a response deadline. Track opposition filing, notice preparation/dispatch, office/applicant receipt, legal service, reply, and any extension separately.
- **Legal periods/forms:** durations in the owner's explanation are illustrative, not fixed legal rules. Do not hardcode a statutory period or assume the extension form number; verify the applicable legal source and form before calculating a deadline.

### Open questions

1. **Starting stage.** CMS currently creates new cases at Stage 1; Ledger requirements allow a case to arrive at a later stage. For the unified fresh system, should every new case start at Stage 1, or can an authorized operator set a later starting stage with an audited reason? Suggested default: Stage 1 only until an explicit, audited later-stage intake rule is agreed.
2. **Client Code format.** Workflow currently expects numeric client codes; Ledger uses prefixed codes/series; CMS accepts text. What is the single canonical new Client Code format, and is it immutable once assigned? Suggested default: globally unique, immutable text code with any series/prefix as separate fields.
3. **Case-reference uniqueness.** CMS intentionally permits repeated series/client-code/case-number references; Workflow builds a visible reference from those segments. Should the combined system reject a duplicate visible reference for new records? Suggested default: enforce uniqueness for new generated case references while preserving UUID as the immutable identity; this changes a documented CMS behavior and needs confirmation.
4. **Fee schedule edits.** Which rate applies when an agreement changes after a case has started? Suggested default: use the schedule effective on the stage-work-completed date and snapshot it on the charge; never reprice an existing charge.
5. **Receipt allocation.** May a receipt be allocated across multiple cases/charges? Should an unassigned receipt remain as unapplied client credit or require allocation at entry? Suggested default: explicit allocation to one or more selected charges; unapplied credit is visible and cannot clear any stage until allocated.
6. **Charge correction/reversal.** If the one stage charge is later reversed/voided, may a replacement stage charge be created for that same case/stage? Suggested default: no second stage charge; use audited adjustment/reversal entries so the uniqueness invariant remains.
7. **Lifecycle completion.** What qualifies a case for COMPLETED, and can it be marked before the final legal stage? Suggested default: explicit authorized action after the required legal/document work is finished; do not infer completion solely from a UI status.
8. **Archive restoration.** Is UNARCHIVE permitted, and which role may perform it? Suggested default: explicit authorized unarchive with reason and its own audit event; it does not create charges or alter lifecycle.
9. **Boss approval scope.** Which action classes must be submitted for Boss approval versus performed directly by an operator? Suggested default: require approval for cancellation/completion/reopen, client/case ownership transfer, refunds/waivers/financial corrections, and other owner-designated high-impact actions; do not require approval for routine reads or ordinary case edits.
10. **Same-user exception.** When one authorized owner both approves and executes, should a mandatory exception reason be captured in addition to the distinct decision and execution events? Suggested default: yes.
11. **Data protection and Sheets mirror.** Should applicant CNIC be field-encrypted beyond Supabase at-rest encryption, and should the new system retain the existing asynchronous Google Sheets mirror? Suggested default: keep CNIC out of audit/log payloads and restrict it to authorized server-side document generation; retain the mirror only if its access and field scope are explicitly approved.
12. **Case transfer financial treatment.** When a case changes clients, should already-posted charges/receipts remain under the original client account, or should an explicitly approved outstanding balance/credit be transferred? Suggested default: keep posted history with its original account and create a balanced, audited transfer entry only for an explicitly approved amount.
13. **Opening balances.** Should the fresh system allow an audited opening-balance transaction for a new client without importing historical transaction rows? Suggested default: allow only an owner-approved opening-balance entry with reason and supporting reference; never use a mutable balance field.
14. **Currency terminology.** What currency do the existing `Rs`/`Rs.` examples represent, and what currency code and staff-facing format should the target use? Suggested default: confirm the jurisdiction and display label before storing a code; do not assume PKR from the examples alone.
15. **Reliable opposition information.** What evidence and verification threshold makes an early opposition report reliable enough to place the workflow hold, and which role may confirm it? Suggested default: require an evidence-linked, reasoned verification action; do not treat an unverified screenshot as confirmed.
16. **Official service evidence.** Which documents and delivery evidence establish the legally relevant service/delivery date, and who is the valid recipient (applicant, representative, or another party)? Suggested default: require a separately recorded, verified service event and retain its evidence; never infer service from office receipt alone.
17. **Publication period.** What source defines the applicable opposition/publication period for deciding that a case may proceed when no opposition is filed? The existing CMS has an internal counter, but it is not established as a statutory rule. Suggested default: do not auto-clear the period until an owner-approved legal source and calculation rule are documented.
18. **Response deadlines and extensions.** What is the applicable reply period after verified service, how is it calculated, what extension period applies, and which form is used? TM-56 and TM-57 must not be assumed. Suggested default: keep the due date unresolved until the applicable legal source/form is verified; record later assessments and decisions append-only.
19. **Demand Note payment readiness.** Which action(s) may proceed after verified early Demand Note acknowledgment—client charge creation, client payment collection, government-fee payment, or another step? Suggested default: readiness authorizes only the explicitly selected operational step; no ledger charge, receipt, or external payment occurs automatically.
20. **Hold scope and release.** Does an active opposition hold block every legal-stage transition and document-generation action, or only normal application progression and Demand Note issuance? What verified event allows release? Suggested default: block normal legal progression and Demand Note issuance; allow opposition-response work, keep ledger records independent, and require an authorized reasoned release.
21. **Existing internal counters.** Should the current publication, opposition-response, and certificate-acknowledgment counters be retained as clearly labeled internal reminders, revised, or removed? Suggested default: retain none until the owner confirms the reminder purpose and rule; never present them as legal deadlines.
22. **Existing Demand Note status meaning.** Does the current stored `D-Note Received` sub-stage represent early image/reference acknowledgment, physical receipt of the Demand Note, or another event? Suggested default: preserve its stored value for compatibility, but do not map it to a new legal stage or physical receipt until the owner confirms; record each evidence/receipt event separately.

## 9. Stop point

This design is ready for owner review, not module integration. Resolve the questions above—especially starting-stage and identity rules, reliable-opposition verification, service/deadline rules, Demand Note payment readiness, receipt allocation, and Boss approval scope—before defining implementation tickets or changing any repository code, database, project settings, or deployment.
