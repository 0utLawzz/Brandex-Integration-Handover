import { describe, expect, it } from "vitest";
import {
  buildWorkflowGenerationPayload,
  extractGoogleDriveFileId,
  type WorkflowClientSource,
  type WorkflowGenerationSource,
} from "./workflowDocuments";

const record: WorkflowGenerationSource = {
  id: "case-1",
  type: "X",
  client_code: "100",
  case_number: "001",
  application_name: "Existing application title",
  tm_cpr_number: "123456",
  nice_class: "35",
  filing_date: "2026-01-02",
  status: "STAGE 1",
  lifecycle_state: "ACTIVE",
  is_archived: false,
  sub_status: "Filing",
  serial_no: "BDX-001",
  trademark_category: "Initial Trademark",
  class_description: "Business services",
  mark_name: "BRANDEX SAMPLE",
  applicant_name: "Synthetic Applicant",
  father_name: null,
  cnic: null,
  issue_date: null,
  expiry_date: null,
  trading_as: null,
  applicant_address: null,
  usage_year: null,
  consultant_name: null,
  consultant_address: null,
  tracking_id: null,
  drive_folder_id: null,
};

const client: WorkflowClientSource = {
  code: "100",
  name: "Synthetic Client",
  client_prefix: "A",
  city: "Islamabad",
  folder_reference: "SAMPLE",
  drive_folder_id: "folder_ID-1234567",
};

describe("workflow document generation mapping", () => {
  it("maps stored workflow fields and uses the client folder only when the case has none", () => {
    const result = buildWorkflowGenerationPayload(record, client, "2026-02-03");
    expect(result.missingFields).toEqual([]);
    expect(result.driveFolderId).toBe(client.drive_folder_id);
    expect(result.payload).toMatchObject({
      serialNo: "BDX-001",
      tm: "123456",
      classNo: "35",
      folder: "BRANDEX SAMPLE",
      appName: "Synthetic Applicant",
      clientCode: "100",
      caseNo: "001",
      generationDate: "2026-02-03",
    });
  });

  it("requires the actual document fields instead of substituting unrelated case labels", () => {
    const result = buildWorkflowGenerationPayload({
      ...record,
      serial_no: null,
      mark_name: null,
      applicant_name: null,
    }, client, "2026-02-03");
    expect(result.missingFields).toContain("Serial Number");
    expect(result.missingFields).toContain("Mark name");
    expect(result.missingFields).toContain("Applicant name");
    expect(result.payload.folder).toBe("");
  });

  it("rejects malformed saved folder IDs and non-Google document links", () => {
    expect(() => buildWorkflowGenerationPayload({
      ...record,
      drive_folder_id: "https://drive.google.com/drive/folders/folder_ID-1234567",
    }, client, "2026-02-03")).toThrow("saved Google Drive folder ID is invalid");
    expect(extractGoogleDriveFileId("https://docs.google.com/document/d/document_ID-1234567/edit"))
      .toBe("document_ID-1234567");
    expect(extractGoogleDriveFileId("https://attacker.example/file/d/document_ID-1234567")).toBeNull();
    expect(extractGoogleDriveFileId("http://drive.google.com/file/d/document_ID-1234567")).toBeNull();
  });
});
