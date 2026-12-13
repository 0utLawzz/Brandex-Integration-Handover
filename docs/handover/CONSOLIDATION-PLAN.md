# Brandex Work CMS (Content Management System) consolidation plan

## Problem and proposed approach

Combine Brandex Workflow, Brandex Data-Sheet (Brandex-Database-CMS), and Brandex Client Ledger into one repository and one deployable CMS. Use Brandex-Database-CMS as the codebase foundation, with one shared staff login/navigation and a consolidated application backed by a **new, empty Supabase project**.

Retain the current product capabilities: trademark case datasheet and workflow, document generation and the Workflow repo's Drive integrations, plus client accounts, charges, receipts, balances, and reports. Keep Client Ledger financial records authoritative for all new financial activity. The separate Brandex-Drive-Parser repo is out of scope.

Implementation direction confirmed by the owner: retain the Vite CMS app and add Vercel serverless Application Programming Interface (API) functions for protected Workflow operations; use shared canonical client and trademark-case records, with Ledger-specific account/fee/entry data linked to them. Create the capped stage charge only when authorized staff records that the stage work was performed/completed—not when a case enters the stage. The owner confirmed that this work-completion action is not gated on reaching the stage's final legal sub-stage; it records work actually performed and does not advance legal workflow. Make this event idempotent and auditable, record actor/time, and block future charges for STOPPED, CANCELLED, COMPLETED, or archived cases. Keep those four states distinct. CANCELLED and COMPLETED require explicit authorized lifecycle actions; a dedicated, reason-required REOPEN action may reverse them while preserving all previous events and never recreating charges. Archiving is a separate soft flag and must retain the case, history, documents, and all existing financial records.

Add a minimal, private Boss Approval Panel to the plan. It is an approval/instruction queue, not a case editor: the boss can review relevant case details/history and approve or reject a requested action, but cannot directly modify case, ledger, document, or database records. Show and require explicit confirmation of the exact Client Code and Trademark Number before sensitive approvals. Store the original instruction, requested action/reason, approver, timestamp, decision, and a separate execution result. Approval never executes work or marks a stage performed; the owner/operator records completion after carrying out approved work. Approval and execution should normally be done by different people. When necessary, the same authorized owner may do both, but approval and execution remain separate, independently timestamped audit events. Reuse authenticated private access and existing role controls where possible; prefer step-up reauthentication or Multi-Factor Authentication (MFA) to a custom PIN unless the review finds it necessary.

Additional workflow distinctions confirmed by the owner: early acknowledgments (images, screenshots, reference numbers, or other preliminary proof) are not physical hard-copy receipt and are not automatically legal service. Preserve separate evidence, official dispatch, physical receipt by the office/applicant, and verified legal service dates. After acceptance and publication in the Trademark Journal, an application may proceed toward Demand Note processing only after the applicable publication period is verified and no opposition hold remains. A reliable opposition alert immediately holds normal case progression and Demand Note issuance before an official copy arrives; unverified information does not start a legal response deadline. Track opposition filing, notice preparation/dispatch, receipt, service, reply, extension request/decision, and next action as separate events. A verified early Demand Note (TM-11) acknowledgment may support an explicit payment-readiness decision before hard-copy receipt, but does not itself create ledger charges or receipts. Durations shared as office experience are illustrative, not fixed legal rules; do not hardcode periods or assume the extension form number.

Do not import or alter historical records. Keep all existing apps and databases untouched and available as the historical systems; any eventual cutover or retirement requires a separate approval. Inspect actual code, migrations, role/security rules, and tests before carrying behavior forward, especially where current CMS ledger support is partial or requirements differ from implementation.

## Repositories reviewed

- [Brandex-Workflow](https://github.com/0utLawzz/Brandex-Workflow) — Next.js workflow/document-generation application, Supabase-backed, with server routes and Google Apps Script/Drive integrations.
- [Brandex-Database-CMS](https://github.com/0utLawzz/Brandex-Database-CMS) — React/Vite datasheet CMS, Supabase-backed; includes initial Ledger consolidation work.
- [Brandex-Client-Ledger](https://github.com/0utLawzz/Brandex-Client-Ledger) — static HTML/JavaScript financial ledger backed by Supabase.

## Todos

1. Inventory the three repositories' features, data models, auth/roles, integrations, and verification state; document overlaps and gaps.
2. Define the unified app architecture and shared navigation/auth model, using Database-CMS as the code foundation and a new Supabase project as the data target.
3. Design the new empty database schema, planned constraints/indexes and future migration approach, Row-Level Security (RLS), roles, audit behavior, evidence/receipt/service distinctions, opposition holds/deadline tracking, and server-side handling of privileged integrations. Planning only: do not write/apply migrations or import historical data.
4. Integrate and verify the datasheet, workflow/document-generation, ledger, and minimal boss-approval capabilities in one app while preserving financial and workflow invariants; maintain understandable terminology and separate early evidence, physical receipt, legal service, workflow holds, and deadlines; approval and execution remain separate.
5. Validate private access, exact case-identity confirmation, audit behavior, migration/bootstrap setup, and preview deployment; seek explicit approval before any production cutover or changes to existing systems.

## Notes and constraints

- There are three different frontend stacks; choose an incremental integration strategy after inspecting the full source and tests.
- Share staff authentication and navigation, but preserve distinct domain rules and financial ownership boundaries.
- Keep document-generation workflow status, legal filing stage (including STOPPED), lifecycle (active/CANCELLED/COMPLETED), and ARCHIVED flag separate; they are not interchangeable.
- Include Drive/document functionality from Brandex-Workflow where it is part of the current workflow; do not bring in the separate Drive-Parser repo.
- Fresh start means no historical data import; existing databases and deployed apps remain unchanged during implementation.
- No production database changes, migrations, deployment, or retirement of existing systems without explicit approval.

## Risks and controls

- The current CMS uses private Supabase Auth with Admin + Viewer roles; Workflow has its own app-password session. The unified app should keep invite-only/private access and use the CMS auth model, not expose public sign-up. The smallest approval design is an audited request/decision/execution queue rather than a new broad permission framework.
- A Boss Approval Panel introduces separation-of-duties expectations. Approval and execution should normally be performed by different people; an authorized owner may do both when necessary. In that exception, log the approval and execution separately; do not represent it as independent approval.
- Existing case `status` is the legal workflow (including terminal STOPPED); Workflow document processing is a different status track. New lifecycle and archive controls must be separate fields/actions so approval and financial behavior do not conflate them.
- Existing CMS Ledger tables model separate Ledger clients/cases and audited links. The new empty project allows a shared client/case model without importing or reconciling historical conflicts, but requires adapting current Ledger UI and APIs.
- Approval is not execution: no approval action may edit source records, create financial entries, or mark stage work performed. Only the later, authorized execution/completion action may trigger the existing approved work-completion flow.
- Confirmation should use the existing authenticated private account plus a clear identity confirmation and audit record. Add step-up reauthentication/MFA if supported; avoid a shared or client-side-only PIN. Keep account provisioning invite-only and owner-controlled.

## Fresh shared database milestone

**Design draft:** [database-design.md](database-design.md). This is a planning artifact only; no project, schema, migration, code, data, or deployment was created or changed.

The design uses one canonical client/case model, Ledger extensions on those records, separate legal/document/lifecycle/archive states, and append-only workflow/financial/approval audit events. It now distinguishes early evidence, official dispatch, physical receipt, verified legal service, opposition holds, and legal-deadline assessments. It proposes private owner/operator roles with a read-only Boss Panel, secure Row-Level Security (RLS) and Remote Procedure Call (RPC) enforcement, and approval/execution as separate events. The design includes the unresolved business rules and recommended defaults in the linked artifact. Module integration remains blocked until owner review and decisions.

**Checklist status:** Repository inventory, architecture, and Fresh Shared Database design are complete. Module integration is complete on the isolated `integration/shared-modules-development` branch, and the verified snapshot was pushed to the private continuation repository at commit `e81f1e78de606e6d418b8d57d31c2795338ed91b`. A resumed read-only audit is now documented in [RESUMED-AUDIT-REPORT.md](RESUMED-AUDIT-REPORT.md); owner decisions are listed in [OWNER-DECISIONS-REQUIRED.md](OWNER-DECISIONS-REQUIRED.md). Audit findings mean the integrated code is not yet ready for release approval. Existing Brandex repositories, production databases, deployments, and historical data remain untouched. See [the Brandex Workflow design-system investigation](brandex-design-system.md) for the design reference.

## Terminology and staff readability

**Glossary:** [terminology-glossary.md](terminology-glossary.md). All staff-facing screens, workflow definitions, UI labels, reports, exports, and technical documentation must use complete, understandable terms rather than unexplained abbreviations or short codes. Where existing data, APIs, legal forms, or document templates require an internal code, document and maintain its full-name mapping in the glossary. Use existing repository definitions as the source of truth; do not invent expansions or rename legal/business terms. Flag unclear or conflicting meanings for owner clarification. This is a planning/documentation requirement only; no existing repository code or documentation was edited.
