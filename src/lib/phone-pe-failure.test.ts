import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PHONE_PE_FAILURE_CONFIG,
  getPhonePeFailureTitle,
  normalizePhonePeFailureConfig,
  PHONE_PE_FAILURE_LABELS,
  shouldUsePhonePeFailedReceipt,
  shouldUsePhonePeFailure,
} from "./phone-pe-failure";

describe("PHONE PE failure layouts", () => {
  it("provides six independent failure headings", () => {
    assert.deepEqual(Object.values(PHONE_PE_FAILURE_LABELS), [
      "Payment Failed",
      "Transaction Unsuccessful",
      "Payment Not Completed",
      "Transaction Declined",
      "Processing Failed",
      "Payment Could Not Be Completed",
    ]);
  });

  it("normalizes PHONE PE edits without mutating the shared failure defaults", () => {
    const normalized = normalizePhonePeFailureConfig({
      active: "failed5",
      titles: { ...PHONE_PE_FAILURE_LABELS, failed5: "Processing Failed · Demo" },
      presets: {
        ...DEFAULT_PHONE_PE_FAILURE_CONFIG.presets,
        failed5: {
          ...DEFAULT_PHONE_PE_FAILURE_CONFIG.presets.failed5,
          style: { ...DEFAULT_PHONE_PE_FAILURE_CONFIG.presets.failed5.style, accent: "#345678" },
        },
      },
    });

    assert.equal(normalized.active, "failed5");
    assert.equal(normalized.titles.failed5, "Processing Failed · Demo");
    assert.equal(normalized.presets.failed5.style.accent, "#345678");
    assert.notEqual(normalized.presets.failed5, DEFAULT_PHONE_PE_FAILURE_CONFIG.presets.failed5);
    assert.equal(DEFAULT_PHONE_PE_FAILURE_CONFIG.active, "failed1");
    assert.equal(getPhonePeFailureTitle(normalized, "failed"), "Processing Failed · Demo");
  });

  it("does not replace incomplete or successful status labels", () => {
    assert.equal(getPhonePeFailureTitle(DEFAULT_PHONE_PE_FAILURE_CONFIG, "incomplete"), undefined);
    assert.equal(getPhonePeFailureTitle(DEFAULT_PHONE_PE_FAILURE_CONFIG, "success"), undefined);
  });

  it("routes only enabled PHONE PE non-success outcomes to its own failure presenter", () => {
    assert.equal(shouldUsePhonePeFailure(true, "phone-pe", "failed"), true);
    assert.equal(shouldUsePhonePeFailure(true, "phone-pe", "incomplete"), true);
    assert.equal(shouldUsePhonePeFailure(true, "phone-pe", "success"), false);
    assert.equal(shouldUsePhonePeFailure(true, "trxn-int", "failed"), false);
    assert.equal(shouldUsePhonePeFailure(false, "phone-pe", "failed"), false);
  });

  it("uses the dedicated receipt only for failed transactions", () => {
    assert.equal(shouldUsePhonePeFailedReceipt("failed"), true);
    assert.equal(shouldUsePhonePeFailedReceipt("success"), false);
    assert.equal(shouldUsePhonePeFailedReceipt("pending"), false);
    assert.equal(shouldUsePhonePeFailedReceipt("processing"), false);
    assert.equal(shouldUsePhonePeFailedReceipt("incomplete"), false);
  });
});
