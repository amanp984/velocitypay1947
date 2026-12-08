import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createPhonePeTransactionId } from "./phonepe-transaction-id";

describe("PhonePe display transaction IDs", () => {
  it("creates a 24-character ID with 22 digits between two letters", () => {
    const id = createPhonePeTransactionId(() => 0);
    assert.equal(id, `A${"0".repeat(22)}A`);
    assert.match(id, /^[A-Z]\d{22}[A-Z]$/);
  });

  it("changes when a new random value is generated", () => {
    const firstId = createPhonePeTransactionId(() => 0);
    const nextId = createPhonePeTransactionId(() => 0.5);
    assert.equal(nextId, `N${"5".repeat(22)}N`);
    assert.notEqual(firstId, nextId);
  });
});