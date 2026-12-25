import type { Transaction } from "@/lib/upi-store";

export function maskPhonePeAccount(account?: string | null): string {
  if (!account) return "";
  const digits = account.replace(/\D/g, "");
  const lastFour = digits.slice(-4);
  return lastFour ? `XXXXXXXXXX${lastFour}` : "";
}

export type TransactionMonthGroup = {
  key: string;
  label: string;
  transactions: Transaction[];
  total: number;
  sortKey: number;
};

export function groupTransactionsByMonth(transactions: Transaction[]): TransactionMonthGroup[] {
  const groups = new Map<string, TransactionMonthGroup>();
  const newestFirst = [...transactions].sort(
    (left, right) => right.createdAt - left.createdAt || right.id.localeCompare(left.id),
  );

  for (const txn of newestFirst) {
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
        total: 0,
        sortKey: year * 12 + month,
      };
      groups.set(key, group);
    }

    group.transactions.push(txn);
    group.total += txn.amount;
  }

  return [...groups.values()].sort((left, right) => right.sortKey - left.sortKey);
}