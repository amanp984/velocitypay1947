import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createPhonePeTransactionId } from "./phonepe-transaction-id";

describe("PhonePe display transaction IDs", () => {
  it("creates a 12-digit numeric ID", () => {
    const id = createPhonePeTransactionId(() => 0);
    assert.equal(id, "100000000000");
    assert.match(id, /^\d{12}$/);
  });

  it("changes when a new random value is generated", () => {
    const firstId = createPhonePeTransactionId(() => 0);
    const nextId = createPhonePeTransactionId(() => 0.5);
    assert.equal(nextId, "550000000000");
    assert.notEqual(firstId, nextId);
  });
});