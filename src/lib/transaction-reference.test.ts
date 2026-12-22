import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveTransactionReference } from "./transaction-reference";

describe("saved application transaction references", () => {
  it("prefers the persistent application reference over the legacy field", () => {
    const savedReference = "T2612222033373019547727";
    assert.match(savedReference, /^T\d{22}$/);
    assert.equal(resolveTransactionReference(savedReference, "1947476863324"), savedReference);
  });

  it("preserves existing legacy references when no application reference exists", () => {
    assert.equal(resolveTransactionReference(null, "1947476863324"), "1947476863324");
  });

  it("falls back when the optional application reference is blank", () => {
    assert.equal(resolveTransactionReference("  ", "legacy-reference"), "legacy-reference");
  });
});