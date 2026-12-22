import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_TRXN_INT,
  FAILED_TRXN_INT_PRESETS,
  normalizeTrxnInt,
} from "./trxn-int";
import { normalizeTxnStatus, statusUi } from "./txn-status";

describe("TRXN INT failed presets", () => {
  it("provides six separately named failure layouts", () => {
    assert.equal(FAILED_TRXN_INT_PRESETS.length, 6);
    assert.deepEqual(FAILED_TRXN_INT_PRESETS.map((preset) => preset.label), [
      "Failed INT 1 — Minimal Red",
      "Failed INT 2 — Timeline Failure",
      "Failed INT 3 — Detailed Receipt",
      "Failed INT 4 — Incomplete Transaction",
      "Failed INT 5 — Bank Response Error",
      "Failed INT 6 — Compact Failure Card",
    ]);
    assert.equal(new Set(FAILED_TRXN_INT_PRESETS.map((preset) => preset.layout)).size, 6);
  });

  it("clamps independent position settings and preserves the other presets", () => {
    const normalized = normalizeTrxnInt({
      ...DEFAULT_TRXN_INT,
      failedPresets: {
        ...DEFAULT_TRXN_INT.failedPresets,
        failed1: {
          ...DEFAULT_TRXN_INT.failedPresets.failed1,
          visibility: { ...DEFAULT_TRXN_INT.failedPresets.failed1.visibility, status: false, amount: false },
          positions: {
            ...DEFAULT_TRXN_INT.failedPresets.failed1.positions,
            status: { x: 120, y: -120 },
          },
        },
      },
    });

    assert.deepEqual(normalized.failedPresets.failed1.positions.status, { x: 96, y: -96 });
    assert.equal(normalized.failedPresets.failed1.visibility.status, true);
    assert.equal(normalized.failedPresets.failed1.visibility.amount, true);
    assert.deepEqual(normalized.failedPresets.failed2.positions.status, { x: 0, y: 0 });
  });

  it("keeps failed and incomplete statuses distinct and never labels incomplete as success", () => {
    assert.equal(normalizeTxnStatus("failed"), "failed");
    assert.equal(normalizeTxnStatus("incomplete"), "incomplete");
    assert.equal(normalizeTxnStatus(""), "pending");
    assert.equal(statusUi("failed").label, "Failed");
    assert.equal(statusUi("incomplete").title, "Incomplete Transaction");
    assert.equal(statusUi("incomplete").message, "This test transaction was not completed; no real bank or UPI transfer was made.");
    assert.equal(statusUi("processing").color, "#b7791f");
    assert.notEqual(statusUi("incomplete").label, statusUi("success").label);
  });
});