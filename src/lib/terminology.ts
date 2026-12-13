export const TERM_MAP = {
  stage1: "Stage 1 - Filing and Acknowledgement",
  stage2: "Stage 2 - Assignment and Outcome",
  stage3: "Stage 3 - Publication and Demand Note",
  stage4: "Stage 4 - Certificate Processing",
  stopped: "Stopped - Legal Work Stopped",
  demandNoteReceived: "Demand Note Received",
  demandNoteSubmitted: "Demand Note Submitted",
  certificateAcknowledgement: "Certificate Acknowledgement",
  certificateReceived: "Certificate Received",
  certificateDispatched: "Certificate Dispatched",
  tm11: "Trademark Registry Form TM-11 - Demand Note",
  tm56: "Trademark Registry Form TM-56",
  tm57: "Trademark Registry Form TM-57",
  applicantIdentityCard: "Applicant Identity Card Number",
  documentReceipt: "Physical Document Receipt",
  legalService: "Verified Legal Service or Delivery",
  oppositionHold: "Opposition Workflow Hold",
  paymentReadiness: "Payment Process Readiness",
} as const;

export function formatStoredTerm(value: string | null | undefined): string {
  if (!value) return "";

  const exact: Record<string, string> = {
    "STAGE 1": TERM_MAP.stage1,
    "STAGE 2": TERM_MAP.stage2,
    "STAGE 3": TERM_MAP.stage3,
    "STAGE 4": TERM_MAP.stage4,
    "STOPPED": TERM_MAP.stopped,
    "D-Note Received": TERM_MAP.demandNoteReceived,
    "D-Note Submitted": TERM_MAP.demandNoteSubmitted,
    "CER Acknowledge": TERM_MAP.certificateAcknowledgement,
    "CER Received": TERM_MAP.certificateReceived,
    "CER Dispatch": TERM_MAP.certificateDispatched,
  };

  return exact[value] ?? value;
}
