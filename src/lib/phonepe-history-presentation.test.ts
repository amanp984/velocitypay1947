import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getNextPhonePeHistoryTimeUpdateAt,
  getPhonePeHistoryPresentation,
  getPhonePeHistoryRecipientDetails,
  getPhonePeHistoryTimeDisplay,
  getPhonePeHistoryTransferDetails,
} from "./phonepe-history-presentation";
import type { MyAccount, Transaction } from "./upi-store";

const BASE_TXN: Transaction = {
  id: "history-test",
  amount: 125,
  type: "sent",
  status: "success",
  beneficiaryName: "Preview Recipient",
  accountNumber: "1234567890123902",
  paymentMethod: "bank_transfer",
  bankId: "indian-bank",
  bankName: "Indian Bank",
  utr: "test-reference",
  txnId: "T1234567890123456789012",
  createdAt: Date.UTC(2026, 11, 30, 12),
};

describe("PHONE PE History status presentation", () => {
  it("keeps success direction colors accurate without labeling received funds as debits", () => {
    assert.deepEqual(getPhonePeHistoryPresentation("success", "sent"), {
      amountTone: "text-foreground",
      statusLabel: null,
    });
    assert.deepEqual(getPhonePeHistoryPresentation("success", "received"), {
      amountTone: "text-success",
      statusLabel: null,
    });
  });

  it("never styles a non-success status as success and exposes its actual label", () => {
    const cases = [
      { status: "failed", label: "Failed", tone: "text-destructive" },
      { status: "pending", label: "Pending", tone: "text-warning" },
      { status: "processing", label: "Processing", tone: "text-warning" },
      { status: "incomplete", label: "Incomplete", tone: "text-warning" },
    ] as const;

    for (const testCase of cases) {
      assert.deepEqual(getPhonePeHistoryPresentation(testCase.status, "sent"), {
        amountTone: testCase.tone,
        statusLabel: testCase.label,
      });
    }
  });
});

describe("PHONE PE History time display", () => {
  const now = Date.UTC(2026, 11, 30, 12);

  it("uses relative labels under 24 hours and the local transaction date at exactly 24 hours", () => {
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 59_999, now), { kind: "relative", text: "Just now" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 60_000, now), { kind: "relative", text: "1 minute ago" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 35 * 60_000, now), { kind: "relative", text: "35 minutes ago" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 7 * 60 * 60_000, now), { kind: "relative", text: "7 hours ago" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - (23 * 60 + 59) * 60_000, now), { kind: "relative", text: "23 hours ago" });

    const timestamp = now - 24 * 60 * 60_000;
    const date = new Date(timestamp);
    assert.deepEqual(getPhonePeHistoryTimeDisplay(timestamp, now), {
      kind: "absolute",
      date: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      time: date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }),
    });
    assert.equal(getPhonePeHistoryTimeDisplay(now - 25 * 60 * 60_000, now)?.kind, "absolute");
  });

  it("schedules the next label change at exact minute, hour, and 24-hour boundaries", () => {
    const timestamp = now - 35 * 60_000 - 20_000;
    assert.equal(getNextPhonePeHistoryTimeUpdateAt(now, [timestamp]), timestamp + 36 * 60_000);

    const almostDayOld = now - 23 * 60 * 60_000 - 59 * 60_000;
    assert.equal(getNextPhonePeHistoryTimeUpdateAt(now, [almostDayOld]), almostDayOld + 24 * 60 * 60_000);
    assert.equal(getNextPhonePeHistoryTimeUpdateAt(now, [now - 24 * 60 * 60_000]), null);
  });
});

describe("PHONE PE History recipient and funding details", () => {
  it("shows bank-account transactions with only the final four account digits", () => {
    assert.deepEqual(getPhonePeHistoryRecipientDetails(BASE_TXN), {
      kind: "bank-account",
      bankId: "indian-bank",
      bankName: "Indian Bank",
      maskedAccount: "XXXXXXXXXX3902",
    });
  });

  it("shows a saved UPI ID and method without bank-account details", () => {
    const upiTxn: Transaction = {
      ...BASE_TXN,
      accountNumber: "",
      upiId: "aman@upi",
      paymentMethod: "upi",
    };
    assert.deepEqual(getPhonePeHistoryRecipientDetails(upiTxn), {
      kind: "upi",
      upiId: "aman@upi",
      paymentMethod: "UPI",
    });
  });

  it("uses the linked sender account only when the transaction snapshot lacks those fields", () => {
    const txn: Transaction = { ...BASE_TXN, fromAccountId: "sender-account" };
    const linked: MyAccount = {
      id: "sender-account",
      bankId: "federal-bank",
      bankName: "Federal Bank",
      accountNumber: "98765432109460",
      holderName: "Preview Owner",
      balance: 0,
      createdAt: BASE_TXN.createdAt,
    };
    assert.deepEqual(getPhonePeHistoryTransferDetails(txn, linked), {
      label: "Debited from",
      bankId: "federal-bank",
      bankName: "Federal Bank",
      maskedAccount: "XXXXXXXXXX9460",
    });
  });

  it("uses the saved receiving bank and masked account for incoming transactions", () => {
    const incoming: Transaction = { ...BASE_TXN, type: "received" };
    assert.deepEqual(getPhonePeHistoryTransferDetails(incoming), {
      label: "Credited to",
      bankId: "indian-bank",
      bankName: "Indian Bank",
      maskedAccount: "XXXXXXXXXX3902",
    });
  });
});