import type { Transaction } from "@/lib/upi-store";

export type PaytmMonthSummary = {
  key: string;
  label: string;
  transactions: Transaction[];
  count: number;
  debits: number;
  credits: number;
  total: number;
  sortKey: number;
};

export function summarizePaytmMonths(transactions: Transaction[]): PaytmMonthSummary[] {
  const groups = new Map<string, PaytmMonthSummary>();
  const ordered = [...transactions].sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id));

  for (const txn of ordered) {
    const date = new Date(txn.createdAt);
    const year = date.getFullYear();
    const month = date.getMonth();
    const key = `${year}-${String(month + 1).padStart(2, "0")}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        key,
        label: date.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
        transactions: [],
        count: 0,
        debits: 0,
        credits: 0,
        total: 0,
        sortKey: year * 12 + month,
      };
      groups.set(key, group);
    }
    group.transactions.push(txn);
    group.count += 1;
    group.total += txn.amount;
    if (txn.type === "received") group.credits += txn.amount;
    else group.debits += txn.amount;
  }

  return [...groups.values()].sort((a, b) => b.sortKey - a.sortKey);
}