import { groupTransactionsByMonth } from "./pure-phone-history";
import type { Transaction } from "./upi-store";

function transaction(id: string, amount: number, createdAt: string): Transaction {
  return {
    id,
    amount,
    type: "sent",
    status: "success",
    beneficiaryName: id,
    bankId: "bank",
    bankName: "Bank",
    utr: `utr-${id}`,
    txnId: `txn-${id}`,
    createdAt: Date.parse(createdAt),
  };
}

const groups = groupTransactionsByMonth([
  transaction("older", 75, "2025-12-31T23:59:00Z"),
  transaction("newest", 125, "2026-02-02T08:00:00Z"),
  transaction("failed", 25, "2026-02-01T08:00:00Z"),
  transaction("middle", 50, "2026-01-10T08:00:00Z"),
]);

if (groups.map((group) => group.key).join(",") !== "2026-02,2026-01,2025-12") {
  throw new Error("Transaction months must include every year and sort newest first");
}
if (groups[0]?.transactions.map((txn) => txn.id).join(",") !== "newest,failed") {
  throw new Error("Transactions within each month must sort newest first");
}
if (groups[0]?.total !== 150 || groups[1]?.total !== 50 || groups[2]?.total !== 75) {
  throw new Error("Monthly totals must sum every corresponding transaction amount");
}

console.log("PURE PHONE-STYLE history checks passed.");