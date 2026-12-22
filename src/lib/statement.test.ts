import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildStatementCsv } from "./statement";
import type { MyAccount, Transaction } from "./upi-store";

describe("test transaction statement exports", () => {
  it("includes the saved app reference, separate UTR, status, and simulation disclosure", () => {
    const transaction: Transaction = {
      id: "sample-transaction",
      amount: 25,
      type: "sent",
      status: "pending",
      beneficiaryName: "Sample recipient",
      bankId: "sample-bank",
      bankName: "Sample Bank",
      utr: "SIMULATED-UTR-01",
      txnId: "APP0000000000000001",
      createdAt: Date.parse("2026-12-01T10:00:00Z"),
    };
    const account: MyAccount = {
      id: "sample-account",
      bankId: "sample-bank",
      bankName: "Sample Bank",
      accountNumber: "1234567890",
      holderName: "Sample owner",
      balance: 100,
      createdAt: Date.parse("2026-01-01T00:00:00Z"),
    };

    const csv = buildStatementCsv([transaction], account, {
      filterLabel: "All",
      range: {},
    });

    assert.ok(csv.includes("TEST / SIMULATED TRANSACTION RECORDS · NOT BANK CONFIRMED"));
    assert.ok(csv.includes("APP0000000000000001"));
    assert.ok(csv.includes("SIMULATED-UTR-01"));
    assert.ok(csv.includes("Pending"));
  });
});