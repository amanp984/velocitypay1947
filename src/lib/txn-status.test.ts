import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { statusUi } from "./txn-status";

describe("simulation transaction status copy", () => {
  it("keeps success, failed, pending, and processing explanations distinct and test-only", () => {
    const statuses = ["success", "failed", "pending", "processing"] as const;
    const presentations = statuses.map((status) => statusUi(status));
    const messages = presentations.map((presentation) => presentation.message);

    assert.equal(new Set(messages).size, statuses.length);
    assert.equal(new Set(presentations.map((presentation) => presentation.title)).size, statuses.length);
    assert.equal(new Set(presentations.map((presentation) => presentation.color)).size, statuses.length);
    assert.ok(messages.every((message) => /test transaction|test outcome/i.test(message)));
    assert.ok(messages.every((message) => !/has been transferred to the recipient|bank has not confirmed this payment yet/i.test(message)));
  });
});