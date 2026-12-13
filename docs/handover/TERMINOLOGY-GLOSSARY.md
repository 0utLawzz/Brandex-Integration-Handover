# Brandex Work CMS Terminology Glossary

**Status:** Planning reference for owner review; not implemented.  
**Scope:** Terms and internal codes in the Brandex Work CMS consolidation plan and proposed database design.

## Terminology rules

- Use the full, meaningful term in staff-facing screens, notices, reports, exports, and training material. Do not expose a short code alone.
- If an existing repository requires a short code for storage, APIs, document templates, or compatibility, keep it only as an internal value and map it to the full label here and in the implementation's terminology reference.
- Preserve existing legal and business wording. A readable display label may expand a known shorthand, but must not change the underlying meaning or stored value without owner approval.
- Existing repository values define current stored labels and implemented transitions; owner-confirmed clarifications define the intended consolidated behavior where they differ. Document the difference rather than silently changing the existing record meaning.
- Use the checked-in source definitions: `Brandex-Database-CMS/docs/WORKFLOW_BUSINESS_RULES.md`, `Brandex-Database-CMS/docs/LEDGER_REQUIREMENTS.md`, and `Brandex-Workflow/lib/merge-contract.ts`. Where those sources conflict or do not define an expansion, call it out below; do not guess.
- The glossary covers planning terms and known merge-template tags. Before implementation, compare it with every database enum, status, form/document category, report heading, city value, identifier, and UI label; add any discovered terms before exposing them to staff.

## Projects and product areas

| Term or existing name | Meaning |
|---|---|
| **Brandex Work CMS** | Proposed single private staff system combining the three in-scope projects. |
| **Brandex Data-Sheet** | The trademark/case data-sheet capability in `Brandex-Database-CMS`; “Data-Sheet” is the business-area name, not a fourth repository. |
| **Brandex Workflow** | The existing workflow and document-generation project, including its Google Drive behavior. |
| **Brandex Client Ledger** | The existing client financial-account and transaction project. |
| **Brandex-Drive-Parser** | Separate repository excluded from this consolidation; this does not exclude Google Drive integration already used by Brandex Workflow. |
| **CMS** | Content Management System. In this plan, “CMS” may refer to the current Brandex-Database-CMS application or the proposed Brandex Work CMS; use the full product name when that distinction matters. |
| **Boss Approval Panel** | Proposed private, read-only review and decision area. “Boss” means the owner/approver business role; it does not mean that approval directly executes or edits the requested work. |

## Legal filing stages and sub-stages

The four full stage names below are taken from `LEDGER_REQUIREMENTS.md`. The workflow labels and transitions are taken from `WORKFLOW_BUSINESS_RULES.md`. Codes such as `S1` through `S4` may remain internal only.

| Internal code | Full staff-facing stage name | Existing legal workflow labels and meaning |
|---|---|---|
| `S1` | **Stage 1 — Filing and Acknowledgement** | Filing → optional Examination → Acknowledgment. The CMS source stores the spelling **Acknowledgment**; the Ledger's full stage name uses **Acknowledgement**. Preserve the existing stored workflow label and get owner approval before standardizing this spelling in staff-facing material. |
| `S2` | **Stage 2 — Assignment and Outcome** | Assigned → Accepted **or** Hearing; these are alternative outcomes, not a sequence. An Accepted case has the existing agent-payable rule. |
| `S3` | **Stage 3 — Publication and Demand Note** | Published → Demand Note Received → Demand Note Submitted. Existing stored labels include `D-Note Received` and `D-Note Submitted`; “D-Note” is shorthand for **Demand Note** and should not be shown by itself to staff. |
| `S4` | **Stage 4 — Certificate Processing** | Existing stored labels are `CER Acknowledge`, `CER Received`, and `CER Dispatch`. The Ledger source identifies Stage 4 as Certificate processing, so `CER` means **Certificate** in this workflow. Proposed expanded display labels are Certificate Acknowledgement, Certificate Received, and Certificate Dispatch; confirm the Acknowledgment/Acknowledgement spelling before making it canonical. |

### Workflow rules that affect terminology

- **Stopped** is a terminal legal-workflow status, not a lifecycle state. Its reason and history are retained; it cannot progress or be reopened under the current workflow definition.
- **Stage work completion** is a separate financial event. The owner has confirmed that an authorized operator may record it when the work was actually performed, without waiting for the legal stage's final sub-stage. It does not advance the legal workflow.
- **Stage payment** is a financial gate between stages, not a workflow status and not an instruction to advance the case.
- Existing CMS documentation describes internal counters, including a two-calendar-month publication counter, one-calendar-month opposition response counter with a possible one-calendar-month extension, and a 25-day certificate-acknowledgement counter. These are repository-defined internal counters, not verified statutory deadlines. The owner clarifies that durations cited from office experience are illustrative, not fixed statutory timelines. Retain any only as separately labeled internal reminders after owner approval; verify legal sources before creating legal deadlines.
- **TM-11** identifies the Demand Note in the owner's clarification. The existing CMS registry-matching code also uses `TM11`; retain the internal identifier but show **Demand Note (TM-11)** to staff. Its full formal legal title remains unconfirmed.
- **TM56** is an existing registry form identifier and matching field. Its full legal title is not defined in the checked-in repository, and it must not be assumed to be the opposition-extension form. **TM-57** is also unverified and must not be assumed to be the correct extension form.

## Early acknowledgment, physical receipt, and legal service

These are different operational facts, not interchangeable labels or duplicate sub-stages:

| Staff-facing term | Meaning and recording rule |
|---|---|
| **Early acknowledgment / preliminary proof** | An image, screenshot, reference number, or other preliminary information received from office resources. Record the evidence source, received date, claimed event date (if known), and verification state. It is not proof that the original document physically arrived and is not automatically legal service. |
| **Physical document receipt** | The actual hard copy or original document reached the office or applicant. Record who received it, where/for whom, the physical receipt date, and evidence. This event is separate from early acknowledgment, official dispatch, and legal service. |
| **Document receipt** | Receipt/arrival of a physical case document. This is different from a **financial receipt**, which records money received. Use the full phrase in screens, reports, and notifications to avoid ambiguity. |
| **Official dispatch** | An official document/copy was prepared and sent. Record its dispatch date, destination/recipient, reference/tracking evidence, and source. Dispatch alone does not establish a service date unless the applicable rule and evidence verify that result. |
| **Legal service / delivery date** | The legally relevant date on which the notice was served/delivered to the valid recipient. Record it as its own verified event with the recipient, method, date, and evidence. Do not substitute the opposition filing date, preliminary screenshot date, or office hard-copy receipt date. |
| **Stage 1 — Application Acknowledgment** | An early application acknowledgment image/reference may arrive before the physical application document. Record preliminary evidence and any later hard-copy receipt separately. The workflow label does not imply hard-copy receipt. |
| **Stage 3 — Demand Note Acknowledgment** | An early image/reference for the Demand Note may support a separate explicit decision to proceed with the payment process before the hard copy arrives. It does not itself create a ledger charge, client receipt, or government payment. |
| **Stage 4 — Certificate Acknowledgment** | An image/reference confirms that the Demand Note has been accepted, no outstanding issue is apparent, and the certificate is being processed/printed. This is preliminary evidence, distinct from the physical registration certificate reaching the office. |
| **Publication period** | After acceptance and nomination/publication in the Trademark Journal, interested parties may oppose the mark. If no opposition is filed within the applicable verified period, the application may proceed toward Demand Note processing, subject to the applicable process. The period is not to be guessed or treated as a fixed statutory duration based on an internal counter. |
| **Opposition information / opposition filed** | Retain the report/evidence and the filing date as separate facts. Reliable information that an opposition has been filed immediately places the case on a workflow hold, even before the official copy arrives. Unverified information may be recorded for review but does not establish legal service or start the response deadline. |
| **Opposition response deadline** | The deadline is linked to the applicable verified service/delivery date and legally applicable rule, not simply the filing date. Do not calculate it until the source, recipient, service date, and rule are verified. |
| **Extension request and decision** | Record request, form identifier, decision, evidence, and revised deadline as separate events. The correct form number and extension period are not verified; do not assume TM56 or TM57 or a one-month period. |
| **Internal operational reminder** | A staff follow-up target based on an owner-approved office rule. It is not a legal deadline and must be labeled separately. Existing counters are not carried forward until their purpose/rule is confirmed. |
| **Payment readiness** | An explicit operational decision that staff may proceed with a defined payment-process step based on verified evidence. It is not a financial charge, money received, or payment to a government office. |

These evidence and receipt events must not be invented as extra legal stages. Keep the existing legal stage/status track separate from the event/evidence timeline and from the active workflow hold.

## Other workflow and lifecycle statuses

| Existing/internal value | Full staff-facing meaning |
|---|---|
| `In Review` | Document or generated-work item is awaiting review. This is separate from the legal filing stage. |
| `Approved` | The document/workflow item was approved. This does not itself execute a separate business action or create a charge. |
| `Rejected` | The document/workflow item was rejected. |
| `Dispatched` | The document was sent; the Workflow source requires dispatch date and tracking details. |
| `Delivered` | Delivery was recorded; the Workflow source requires delivery date, recipient, and receipt/proof details. |
| `ACTIVE` | Proposed lifecycle value meaning the case is active. It is separate from the legal filing stage and document status. |
| `CANCELLED` | Proposed lifecycle value meaning the case was cancelled. Reopening requires the dedicated, reason-required action agreed in the consolidation plan. |
| `COMPLETED` | Proposed lifecycle value meaning the case was completed. Reopening requires the dedicated, reason-required action agreed in the consolidation plan. |
| `ARCHIVED` / `is_archived` | Archived is a separate preservation flag, not a legal status or lifecycle value. It does not delete the case or financial history. |
| `REOPEN` | Proposed explicit action changing an eligible Cancelled or Completed case back to Active; it does not recreate charges. |
| `UNARCHIVE` | Proposed explicit action restoring an archived record to active use. Permission and reason requirements remain for owner review; it does not change legal status or lifecycle. |
| `D-Note Received`, `D-Note Submitted` | Existing stored short labels for Demand Note Received and Demand Note Submitted. Preserve these values if required for compatibility, but use the full names in staff-facing surfaces. |
| `CER Acknowledge`, `CER Received`, `CER Dispatch` | Existing stored labels for Certificate Processing sub-stages. Keep the existing values unless a separately approved data change is made; display the mapped full names above. |

The five document statuses (`In Review`, `Approved`, `Rejected`, `Dispatched`, `Delivered`) must never be treated as substitutes for legal stage, case lifecycle, or archive state.

### Proposed evidence and deadline terms

| Internal value or term | Full staff-facing meaning |
|---|---|
| `unverified` | Evidence or information has been recorded but has not yet been assessed as reliable. |
| `reliable_information` | An authorized reviewer has assessed the information as reliable enough to trigger the operational response, such as an opposition hold. This does not establish legal service. |
| `official_source_verified` | The evidence source/document was verified as official. This does not by itself prove physical receipt or legal service. |
| `rejected` | The evidence assessment was rejected as unreliable or not applicable; retain the record and decision history. |
| `unresolved` deadline assessment | A deadline cannot yet be confirmed because the relevant service date, rule, or legal source is not verified. Do not invent a due date. |
| `verified` deadline assessment | The due date and applicable basis were reviewed and verified; preserve the service event, source, reviewer, and calculation notes. |
| `superseded` deadline assessment | A later verified assessment replaced this assessment; retain both for audit history. |
| **Workflow hold** | An operational block on normal legal progression or Demand Note issuance after reliable opposition information. It is not the legal status **Stopped**, and it does not create a service date. |
| **Hold Active / Hold Released** | The current operational state of one workflow hold, derived from its append-only hold/release events. Releasing a hold does not itself change the legal stage. |
| `Open`, `Completed`, `Reminder Cancelled` | Proposed internal-reminder states. “Reminder Cancelled” refers only to the reminder; it does not mean that the case was cancelled. |
| `Ready`, `Not Ready`, `Needs Review` | Proposed payment-readiness decisions. They describe whether staff may proceed with a specific action; they are not ledger entries or legal statuses. |
| **Next required action** | The current operational task derived from the opposition timeline; it is not itself a legal status or deadline. |
| **Current opposition summary** | Plain-language view of the latest opposition events and next action. It is derived from the timeline; no additional fixed sequence of legal statuses is assumed. |

## Financial terms and role labels

| Term or code | Meaning |
|---|---|
| **Stage fee** | The agreed amount for a stage; a fee schedule alone is not a posted transaction. |
| **Charge** | A financial debit recorded when the agreed work/processing rule makes the stage fee due. It is not created merely by entering a stage. |
| **Receipt** | An authoritative record of money received. Partial receipts are valid and must be recorded. |
| **Allocation** | The explicit application of a receipt or credit to one or more eligible charges. An unallocated amount does not clear a stage-payment gate. |
| **Refund / reversal / waiver / adjustment** | Separate, reasoned financial events linked to the transaction they affect; they do not erase the original entry. |
| **Agent payable / agent payment** | Amount owed to or paid to an assigned agent. This is separate from the client's charges, receipts, and balance. |
| **PKR** | Proposed ISO currency code for Pakistani rupees. Existing Ledger requirements use `Rs`/`Rs.` and do not define a currency code. Confirm the currency and preferred display format before finalizing the database; staff-facing screens should use the owner-approved full/localized currency label, not unexplained `PKR` or `Rs`. |
| **Admin** | Existing CMS role name. It is not automatically equivalent to the proposed Owner role; role mapping requires owner approval before integration. |
| **Owner** | Proposed target role for owner-level review, approval, and administration. In the Boss Approval Panel, the Owner may not directly edit business records. |
| **Operator** | Proposed target role for staff who carry out authorized case, workflow, and financial operations. |
| **Owner and Operator** (`owner_operator`) | Proposed combined role for a person explicitly authorized to both approve and execute. The approval and execution remain separately recorded events. |
| **Viewer** | Read-only role. Existing repositories use different role models; the target mapping remains subject to review. |
| **User** | Existing CMS role label paired with Admin/Viewer in the workflow source. Do not silently map it to Operator without owner approval. |

## Identifiers, forms, and document-template codes

| Code or field | Known meaning from repository | Required handling |
|---|---|---|
| `TM` | Trademark, used in `TM number` and registry-form identifiers. | Prefer **Trademark Number** in staff labels; preserve exact legal identifiers. |
| `TM5`, `TM6`, `TM11`, `TM16` | Existing trademark-registry form identifiers used for matching. The owner identifies TM-11 with the Demand Note. | Show **Trademark Registry Form TM5**, etc., unless a verified full title is approved. For TM-11, use **Demand Note (TM-11)**; its full formal legal title is still unconfirmed. |
| `TM56` | Existing trademark-registry form identifier and matching field. | Its exact full legal title is not defined in the reviewed repository; owner clarification is required. |
| `TM-57` | Mentioned by the owner as a possible extension-form identifier, not verified in the reviewed repository. | Do not assume it is the applicable extension form; verify the actual form and legal source. |
| `IPO` | The office/departments referenced in existing workflow wording and the owner's explanation. | The reviewed repository does not spell out its official full name. Confirm the organization's preferred full name; do not expand it by guesswork. |
| Case-series values such as `A`, `X`, or `N` | Example internal case-series values in the proposed schema. | They are values, not confirmed abbreviations. Confirm whether each has a business meaning that should be shown to staff; do not invent expansions. |
| `CNIC` / `APP_CNIC` | Applicant identity-card-number field in the current data and merge contract. | The reviewed repository does not spell out the formal expansion. Use a neutral staff label such as **Applicant Identity Card Number** until the owner confirms the official full name; do not assume an expansion. |
| `CLIENT_CODE` | Client Code merge-template tag. | Display **Client Code**; the canonical format and immutability remain open design questions. |
| `CASE_NO` | Case Number merge-template tag. | Display **Case Number**. |
| `TRACKING_ID` | Tracking Identifier merge-template tag. | Display **Tracking Number** or **Tracking Identifier** only as appropriate to the actual dispatch record; confirm preferred wording if they differ. |
| `DRIVE_FOLDER_ID` | Google Drive folder identifier in the merge contract. | Keep internal; staff see a folder name or purpose, not an unexplained identifier. |
| `RECORD_ID`, `CLIENT_ID`, `DISPATCH_DOCUMENT_ID` | Internal record, client, or dispatch-document identifiers. | Expand as **Record Identifier**, **Client Identifier**, and **Dispatch Document Identifier** in technical references; do not expose raw values as business labels. |
| `APP_SO` | Merge tag mapped by the source contract to `fatherName`. | Treat as **Applicant's Father Name** in the field map. The source does not define the letters `SO`; do not infer a different relationship. |
| `NO_IMAGE_TEXT` | Internal merge tag mapped to encoded companion notes (`noImg`). | Exact staff meaning is unclear in the checked-in contract; owner clarification is required before displaying or changing it. |
| City values / `CLIENT_CITY` | Client city field; the contract does not prescribe city-code abbreviations. | Store/display full city names. If legacy records contain short city codes, provide an explicit, reviewed mapping; never guess. |
| `stage1_paid` … `stage4_paid` | Legacy cached flags for whether each of the four stages is paid. | Do not treat these flags as financial evidence; the target design derives stage payment from ledger charges and valid receipt allocations. |
| `status`, `sub_status`, `document_status` | Technical storage fields for status values. | Always identify the status track by its full name: legal workflow, legal sub-stage, document workflow, or lifecycle. Do not present an ambiguous “Status” label when the track matters. |
| `case_id`, `client_id`, `user_id`, `account_id`, `entity_id` | Internal identifiers linking a case, client, user, account, or audited entity. | Expand as **Case Identifier**, **Client Identifier**, **User Identifier**, **Account Identifier**, or **Entity Identifier** in technical references; keep raw identifiers out of ordinary staff labels. |
| `performed_at`, `created_at`, `updated_at`, `occurred_at`, `recorded_at` | Internal timestamps for work performed, record creation/update, event occurrence, or when an event was entered into the system. | Use full staff labels such as **Work Completed At**, **Created At**, **Last Updated**, **Event Date**, and **Recorded At**; do not treat entry time as the underlying event or service date. |
| `received_at`, `claimed_event_date`, `service_date` | Separate dates for when preliminary evidence reached the office, when its source claims the underlying event happened, and the verified legal-service date. | Label each date by what it means; never substitute one for another. |

Other merge-contract tags should be understood by their full field names below. Tags are internal compatibility identifiers, not labels for office staff.

| Internal merge tag | Full field name |
|---|---|
| `SERIAL` | Serial Number |
| `CLASS` | Trademark Class Number |
| `CLASS_DESC` | Class Description |
| `APP_TYPE` | Application Type |
| `APP_NAME` | Applicant Name |
| `ISSUE_DATE` | Issue Date |
| `EXPIRY_DATE` | Expiry Date |
| `FILING_DATE` | Application Filing Date |
| `APP_TRADE` | Applicant's Trading Name |
| `APP_ADD` | Applicant Address |
| `YEAR` | Usage Year |
| `CON_NAME` | Consultant Name |
| `CON_ADD` | Consultant Address |
| `GOODS_SERVICES` | Goods and Services |
| `DATE` | Document Generation Date |
| `FOLDER` | Mark or Case Folder Name |
| `SERIES` | Case Series |
| `CATEGORY` | Document Category |
| `STATUS` | Status; the target design must identify whether it means legal, document, or lifecycle status. |
| `LEGAL_STAGE` | Legal Filing Stage |
| `NOTES` | Notes |
| `DISPATCH_DATE` | Dispatch Date |
| `DISPATCH_NOTE` | Dispatch Note |
| `DELIVERY_DATE` | Delivery Date |
| `RECEIVER` | Recipient or Receiver Name |
| `CLIENT_PREFIX` | Client Code Prefix |
| `CLIENT_NAME` | Client Name |
| `CLIENT_CITY` | Client City |
| `CLIENT_FOLDER_REFERENCE` | Client Folder Reference |
| `LOGO_URL` | Brand Logo Image Address |
| `DISPATCH_PROOF_URL` | Dispatch Proof Document Address |
| `DISPATCH_PROOF_NAME` | Dispatch Proof Document Name |
| `DISPATCH_PROOF_TYPE` | Dispatch Proof Document Type |
| `RECEIPT_URL` | Receipt Image Address |
| `CREATED_AT` | Record Creation Time |
| `UPDATED_AT` | Record Update Time |
| `IMAGE` | Binary image placeholder in the source contract; not a normal text label. |

## Technical abbreviations retained in the design

These are technical terms, not proposed staff-facing labels. Expand them on first use in technical documentation and keep this glossary linked from that documentation.

| Abbreviation or code | Full name and meaning |
|---|---|
| `API` | Application Programming Interface; a defined way for software components to exchange requests and data. |
| `Auth` | Authentication; verifying the identity of a user or service. |
| `CSV` | Comma-Separated Values; a plain-text tabular file format. |
| `DESC` | Descending order; a database sort/index order from highest/newest to lowest/oldest. |
| `FK` | Foreign Key; a database reference to a related record. |
| `HTML` | HyperText Markup Language; the standard markup used to structure web pages. |
| `ID` | Identifier; a value used to distinguish a record or object. |
| `ISO` | International Organization for Standardization; the standards organization that publishes internationally used codes such as currency codes. |
| `JSON` | JavaScript Object Notation; a structured data format. |
| `MFA` | Multi-Factor Authentication; login verification using more than one factor. |
| `MIME` | Multipurpose Internet Mail Extensions; metadata describing a file's media type. |
| `MiB` | Mebibyte; 1,048,576 bytes. Used for file-size limits. |
| `NOT NULL` | Database constraint meaning a value is required and cannot be empty at the database level. |
| `NULL` | Database value meaning a field has no recorded value; it is not the text “null” or a zero amount. |
| `ON DELETE RESTRICT` | Database relationship rule that prevents deleting a record while another record refers to it. |
| `PK` | Primary Key; the database's unique identifier for a row. |
| `PIN` | Personal Identification Number; a secret numeric code. A shared/custom PIN is not the preferred approval control in this plan. |
| `RLS` | Row-Level Security; database rules that limit which rows a user can read or change. |
| `RPC` | Remote Procedure Call; a named server-side function invoked by an application. |
| `SQL` | Structured Query Language; the language used to define and query relational databases. |
| `SELECT` | SQL command for reading/querying data; a database `SELECT` permission allows reading authorized data. |
| `UNIQUE` | Database constraint/index requiring a value or combination of values to occur only once. |
| `URL` | Uniform Resource Locator; a web address. |
| `UUID` | Universally Unique Identifier; a 128-bit identifier commonly used for database records. |
| `UI` | User Interface; the screens and controls a person uses. |
| `auth.uid()` | Supabase database function that returns the authenticated user's identifier for the current request. |
| `anon` | Supabase/PostgreSQL role used for unauthenticated requests; not a staff role. |
| `authenticated` | Supabase/PostgreSQL role used for signed-in requests; application permissions still apply. |
| `service_role` | Privileged Supabase server role that can bypass Row-Level Security; its key must never be exposed to browser code. |
| `PUBLIC` | PostgreSQL grant target meaning all database roles; not a Brandex staff role. |

## Owner clarifications required

1. Confirm whether **Acknowledgment** or **Acknowledgement** is the preferred staff-facing spelling for the Stage 1 sub-stage; preserve the current stored CMS value until then.
2. Confirm authoritative full legal titles, if they must be shown, for Trademark Registry Forms TM5, TM6, TM11, TM16, and TM56. The reviewed repositories only establish the form identifiers.
3. Confirm the formal expansion/preferred staff label for the applicant `CNIC` field.
4. Confirm what the `NO_IMAGE_TEXT` / `noImg` merge field means to staff and whether it is still required.
5. Confirm the target role mapping between existing `Admin` and `User` roles and proposed Owner, Operator, Owner and Operator, and Viewer roles.
6. Confirm whether any existing client-city values use abbreviations; no city-code list or mapping is defined in the reviewed sources.
7. Confirm the currency represented by the Ledger's `Rs`/`Rs.` examples and the target system's stored currency code and staff-facing display format; `PKR` is only a proposal in the database design.
8. Confirm the official full name represented by **IPO** and the authoritative full title of Demand Note form TM-11.
9. Confirm the authoritative opposition-extension form, applicable period, and legal source; do not assume TM56/TM57 or a fixed duration.
10. Define the evidence threshold for a “reliable opposition” alert and the accepted evidence/recipient for recording legal service.
11. Clarify whether the existing stored sub-stage `D-Note Received` means early image/reference acknowledgment, physical receipt, or another event before assigning it a full staff-facing label.
12. Confirm whether case-series values such as `A`, `X`, and `N` have business meanings that need full staff-facing names or are simply identifiers.

