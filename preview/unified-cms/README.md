# Unified CMS test workspace

The working browser-local pilot is at `/unified-cms/index.html`. The earlier static summary is separate. The release includes two synthetic cases, six work areas, an A4 report, and no database connection. Do not enter real case, financial or identity data. Clear sample storage with Reset. The independent source systems remain unchanged.

## Existing source seams and limits

| Area | Reviewed source | Test workspace behavior |
| --- | --- | --- |
| CMS | [Database CMS workflow rules](https://github.com/0utLawzz/Brandex-Database-CMS/blob/main/docs/WORKFLOW_BUSINESS_RULES.md), `src/lib/api.ts`, `AssignedPage.tsx`, `RecordView.tsx` | Filing → optional Examination → Acknowledgment; Assigned → Accepted or Hearing; Published → Demand Note; CER acknowledgment → received → dispatch. Delivery confirmation is tracked separately rather than relabeling dispatch. Current entry and agent assignment age from recorded dates. |
| Agent account | `assignStage2Agent`, `record_agent_payment` | Set agent and rate while Assigned; one payable on Accepted, distinct from client receipts. |
| Ledger | Handover `src/lib/ledgerPayments.ts`, `complete_stage_work`, `record_client_receipt` | Explicit make-due action; partial/duplicate/overpay tests; checked by the local simulation engine. Current CMS payment-before-advance applies in this test. This does not decide whether to soften production gates. No receipt, fee, bank, refund or live accounting write. |
| Document generation | [Workflow Doc Studio](https://github.com/0utLawzz/Brandex-Workflow/blob/main/lib/doc-studio/templates.ts) | Draft → approve exact revision → generate and download immutable sample HTML. Office cover separate from applicant preview; no live template service, signature, share URL, final PDF automation or filing. |
| Journal | CMS `PublicationPipelinePage.tsx`, `journal_registry`, `run_journal_match` | Match synthetic TM and class; publication +2 calendar months; opposition +1 calendar month with one extension; demand-note submission +25 days. These are internal counters, not legal deadlines. No live journal ingestion. |
| Reports | [CMS Print A4](https://github.com/0utLawzz/Brandex-Database-CMS/blob/main/src/pages/RecordView.tsx), [Client Ledger report and acknowledgement](https://github.com/0utLawzz/Brandex-Client-Ledger/blob/main/gaps-print.js) | Use the existing logo and report hierarchy as the design reference. White print background; full sample case identifers, stages, agent, counters, ledger, documents and recent history. |

Run `node --test preview/unified-cms/*.check.mjs` from the repository root. Before wiring production: use a separate test tenant and authorized staff identities, implement server-side idempotency and outstanding checks inside the finance transaction, and verify the real document renderer and evidence stores. Decide explicitly on payment/ACK guard differences before any migration; this pilot is not a substitute for official forms or live audit logs.
