import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { summarizePaytmMonths } from "./paytm-history";
import type { Transaction } from "./upi-store";

const txn = (id: string, createdAt: number, amount: number, type: Transaction["type"], status: Transaction["status"]): Transaction => ({
  id,
  amount,
  type,
  status,
  beneficiaryName: id,
  bankId: "upi",
  bankName: "UPI",
  utr: `REF-${id}`,
  txnId: `TXN-${id}`,
  createdAt,
});

describe("PAYTM history monthly summaries", () => {
  it("groups by month and totals every saved test record by direction", () => {
    const november = new Date(2026, 10, 4).getTime();
    const december = new Date(2026, 11, 3).getTime();
    const groups = summarizePaytmMonths([
      txn("paid", november, 100, "sent", "success"),
      txn("failed", november + 1, 25, "sent", "failed"),
      txn("received", november + 2, 40, "received", "pending"),
      txn("new-month", december, 75, "sent", "processing"),
    ]);

    assert.equal(groups.length, 2);
    assert.equal(groups[0]?.key, "2026-12");
    assert.equal(groups[0]?.count, 1);
    assert.equal(groups[0]?.debits, 75);
    assert.equal(groups[1]?.key, "2026-11");
    assert.equal(groups[1]?.count, 3);
    assert.equal(groups[1]?.debits, 125);
    assert.equal(groups[1]?.credits, 40);
    assert.equal(groups[1]?.total, 165);
  });
});