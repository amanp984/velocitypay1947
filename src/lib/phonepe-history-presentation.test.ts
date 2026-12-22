import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getPhonePeHistoryPresentation } from "./phonepe-history-presentation";

describe("PHONE PE History status presentation", () => {
  it("keeps success direction colors accurate without labeling received funds as debits", () => {
    assert.deepEqual(getPhonePeHistoryPresentation("success", "sent"), {
      amountTone: "text-foreground",
      statusLabel: null,
    });
    assert.deepEqual(getPhonePeHistoryPresentation("success", "received"), {
      amountTone: "text-success",
      statusLabel: null,
    });
  });

  it("never styles a non-success status as success and exposes its actual label", () => {
    const cases = [
      { status: "failed", label: "Failed", tone: "text-destructive" },
      { status: "pending", label: "Pending", tone: "text-warning" },
      { status: "processing", label: "Processing", tone: "text-warning" },
      { status: "incomplete", label: "Incomplete", tone: "text-warning" },
    ] as const;

    for (const testCase of cases) {
      assert.deepEqual(getPhonePeHistoryPresentation(testCase.status, "sent"), {
        amountTone: testCase.tone,
        statusLabel: testCase.label,
      });
    }
  });
});