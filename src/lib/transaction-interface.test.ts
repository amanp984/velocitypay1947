import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeTransactionInterface,
  resolveTransactionInterface,
  transactionStyleKeyForInterface,
} from "./transaction-interface";

describe("saved transaction interface selection", () => {
  it("maps CLASSIC to its own transaction layout, not the global appearance preset", () => {
    assert.equal(transactionStyleKeyForInterface("classic", "int6"), "int7");
    assert.deepEqual(resolveTransactionInterface("classic", "int6"), { kind: "trxn-int", presetKey: "int7" });
  });

  it("uses the selected PHONE PE transaction interface only when explicitly selected", () => {
    assert.deepEqual(resolveTransactionInterface("phone-pe", "int6"), { kind: "phone-pe" });
    assert.deepEqual(resolveTransactionInterface("trxn-int", "int6"), { kind: "trxn-int", presetKey: "int6" });
  });

  it("keeps MODERN, MINIMAL, and PROFESSIONAL mapped to their existing layouts", () => {
    assert.equal(transactionStyleKeyForInterface("modern", "int6"), "int5");
    assert.equal(transactionStyleKeyForInterface("minimal", "int6"), "int4");
    assert.equal(transactionStyleKeyForInterface("professional", "int6"), "int2");
  });

  it("normalizes unknown saved identifiers to the existing TRXN INT selection", () => {
    assert.equal(normalizeTransactionInterface("missing-preset"), "trxn-int");
  });
});