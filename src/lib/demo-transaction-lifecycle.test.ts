import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canAdminSetDemoFinalOutcome, chooseDemoFinalOutcome, chooseDemoInitialStatus } from "./demo-transaction-lifecycle";

describe("Admin demo transaction lifecycle defaults", () => {
  it("keeps configured Success or Failed outcomes unchanged", () => {
    assert.equal(chooseDemoFinalOutcome("success", () => 0.99), "success");
    assert.equal(chooseDemoFinalOutcome("failed", () => 0), "failed");
  });

  it("uses the existing 7-to-2 success/fail mix when no rule has a terminal outcome", () => {
    assert.equal(chooseDemoFinalOutcome(undefined, () => 0.77), "success");
    assert.equal(chooseDemoFinalOutcome(undefined, () => 0.78), "failed");
    assert.equal(chooseDemoFinalOutcome("pending", () => 0.78), "failed");
    assert.equal(chooseDemoFinalOutcome("processing", () => 0.77), "success");
  });

  it("starts new demo rows as Pending or Processing only", () => {
    assert.equal(chooseDemoInitialStatus(() => 0.49), "pending");
    assert.equal(chooseDemoInitialStatus(() => 0.5), "processing");
  });

  it("blocks early Admin finalization but allows a due or explicitly resolved row", () => {
    const now = 1_000;
    assert.equal(canAdminSetDemoFinalOutcome({ now, scheduledAt: 1_001, finalizedAt: null, reviewRequired: false }), false);
    assert.equal(canAdminSetDemoFinalOutcome({ now, scheduledAt: 1_000, finalizedAt: null, reviewRequired: false }), true);
    assert.equal(canAdminSetDemoFinalOutcome({ now, scheduledAt: 9_000, finalizedAt: 500, reviewRequired: false }), true);
    assert.equal(canAdminSetDemoFinalOutcome({ now, scheduledAt: null, finalizedAt: null, reviewRequired: true }), true);
  });
});