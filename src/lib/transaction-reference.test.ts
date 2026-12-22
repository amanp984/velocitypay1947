import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveTransactionReference } from "./transaction-reference";

describe("saved application transaction references", () => {
  it("prefers the persistent application reference over the legacy field", () => {
    assert.equal(resolveTransactionReference("APP0000000000000001", "1947476863324"), "APP0000000000000001");
  });

  it("preserves existing legacy references when no application reference exists", () => {
    assert.equal(resolveTransactionReference(null, "1947476863324"), "1947476863324");
  });

  it("falls back when the optional application reference is blank", () => {
    assert.equal(resolveTransactionReference("  ", "legacy-reference"), "legacy-reference");
  });
});