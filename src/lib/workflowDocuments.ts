export interface WorkflowGenerationSource {
  id: string;
  type: string;
  client_code: string;
  case_number: string;
  application_name: string;
  tm_cpr_number: string | null;
  nice_class: string | null;
  filing_date: string;
  status: string;
  lifecycle_state: string;
  is_archived: boolean;
  sub_status: string | null;
  serial_no: string | null;
  trademark_category: string | null;
  class_description: string | null;
  mark_name: string | null;
  applicant_name: string | null;
  father_name: string | null;
  cnic: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  trading_as: string | null;
  applicant_address: string | null;
  usage_year: string | null;
  consultant_name: string | null;
  consultant_address: string | null;
  tracking_id: string | null;
  drive_folder_id: string | null;
}

export interface WorkflowClientSource {
  code: string;
  name: string;
  client_prefix: string | null;
  city: string | null;
  folder_reference: string | null;
  drive_folder_id: string | null;
}

export interface WorkflowGenerationResult {
  payload: Record<string, unknown>;
  missingFields: string[];
  driveFolderId: string;
}

const DRIVE_ID = /^[A-Za-z0-9_-]{10,200}$/;

export function extractGoogleDriveFileId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (!["drive.google.com", "docs.google.com"].includes(url.hostname)) return null;
    const id = url.pathname.match(/\/(?:document|spreadsheets|presentation|file)\/d\/([A-Za-z0-9_-]{10,200})(?:\/|$)/)?.[1];
    return id && DRIVE_ID.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function buildWorkflowGenerationPayload(
  record: WorkflowGenerationSource,
  client: WorkflowClientSource,
  generationDate: string,
): WorkflowGenerationResult {
  const driveFolderId = record.drive_folder_id || client.drive_folder_id || "";
  if (driveFolderId && !DRIVE_ID.test(driveFolderId)) {
    throw new Error("The saved Google Drive folder ID is invalid.");
  }

  const required: Array<[keyof WorkflowGenerationSource, string]> = [
    ["serial_no", "Serial Number"],
    ["tm_cpr_number", "Trademark number"],
    ["nice_class", "Class number"],
    ["class_description", "Class description"],
    ["trademark_category", "Trademark category"],
    ["mark_name", "Mark name"],
    ["applicant_name", "Applicant name"],
  ];
  const missingFields = required
    .filter(([key]) => !String(record[key] ?? "").trim())
    .map(([, label]) => label);
  if (!client.code.trim()) missingFields.push("Client code");
  if (!record.case_number.trim()) missingFields.push("Case number");

  return {
    missingFields,
    driveFolderId,
    payload: {
      serialNo: record.serial_no ?? "",
      tm: record.tm_cpr_number ?? "",
      classNo: record.nice_class ?? "",
      classDesc: record.class_description ?? "",
      appType: record.trademark_category ?? "",
      appName: record.applicant_name ?? "",
      appSo: record.father_name ?? "",
      appCnic: record.cnic ?? "",
      issueDate: record.issue_date ?? "",
      expiryDate: record.expiry_date ?? "",
      filingDate: record.filing_date,
      appTrade: record.trading_as ?? "",
      appAdd: record.applicant_address ?? "",
      year: record.usage_year ?? "",
      conName: record.consultant_name ?? "",
      conAddr: record.consultant_address ?? "",
      folder: record.mark_name ?? "",
      clientId: client.code,
      clientCode: record.client_code,
      caseNo: record.case_number,
      selectionMenu: record.type,
      category: record.trademark_category ?? "",
      status: record.status,
      filingProcess: record.sub_status ?? "",
      trackingId: record.tracking_id ?? "",
      clientPrefix: client.client_prefix ?? "",
      clientName: client.name,
      clientCity: client.city ?? "",
      clientFolderReference: client.folder_reference ?? "",
      driveFolderId,
      recordId: record.id,
      generationDate,
    },
  };
}

export const GENERATED_DOCUMENT_LABELS: Record<"TM-1" | "TM-48", string> = {
  "TM-1": "Trademark Application Form (TM-1)",
  "TM-48": "Agent Authorization Form (TM-48)",
};
