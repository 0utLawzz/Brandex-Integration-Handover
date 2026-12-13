import { describe, expect, it } from "vitest";
import { TERM_MAP, formatStoredTerm } from "./terminology";

describe("staff-facing terminology", () => {
  it("expands known stage and sub-stage values", () => {
    expect(formatStoredTerm("STAGE 1")).toBe("Stage 1 - Filing and Acknowledgement");
    expect(formatStoredTerm("D-Note Received")).toBe("Demand Note Received");
    expect(formatStoredTerm("CER Dispatch")).toBe("Certificate Dispatched");
  });

  it("preserves unknown values for owner or source clarification", () => {
    expect(formatStoredTerm("TM-57")).toBe("TM-57");
  });

  it("uses full meaningful names for regulated evidence concepts", () => {
    expect(TERM_MAP.documentReceipt).toBe("Physical Document Receipt");
    expect(TERM_MAP.legalService).toBe("Verified Legal Service or Delivery");
    expect(TERM_MAP.oppositionHold).toBe("Opposition Workflow Hold");
  });
});
