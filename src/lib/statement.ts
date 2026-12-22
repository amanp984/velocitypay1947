/**
 * Account statement builder.
 *
 * Reads the SAME central transaction store the rest of the app uses — there
 * is no separate statement dataset — so exports and Balance & History can
 * never disagree (including admin-edited statuses).
 */
import { formatINR, maskAccount, type MyAccount, type Transaction } from "@/lib/upi-store";
import { direction, directionLabel, directionSign, statusUi, txnMode } from "@/lib/txn-status";


export type StatementFilter =
  | "all"
  | "debit"
  | "credit"
  | "upi"
  | "bank"
  | "success"
  | "failed"
  | "pending"
  | "processing";

export const STATEMENT_FILTERS: { key: StatementFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "debit", label: "Debit" },
  { key: "credit", label: "Credit" },
  { key: "upi", label: "UPI" },
  { key: "bank", label: "Bank Transfer" },
  { key: "success", label: "Success" },
  { key: "failed", label: "Failed" },
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
];

export type StatementRange = { from?: string; to?: string };

export function filterStatement(
  txns: Transaction[],
  filter: StatementFilter,
  range: StatementRange = {},
): Transaction[] {
  const fromMs = range.from ? new Date(`${range.from}T00:00:00`).getTime() : undefined;
  const toMs = range.to ? new Date(`${range.to}T23:59:59.999`).getTime() : undefined;

  return [...txns]
    .filter((t) => {
      if (fromMs != null && t.createdAt < fromMs) return false;
      if (toMs != null && t.createdAt > toMs) return false;
      switch (filter) {
        case "all":
          return true;
        case "debit":
          return direction(t) === "debit";
        case "credit":
          return direction(t) === "credit";
        case "upi":
          return txnMode(t) === "UPI";
        case "bank":
          return txnMode(t) === "Bank Transfer";
        default:
          return t.status === filter;
      }
    })
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function statementTotals(rows: Transaction[]) {
  let debit = 0;
  let credit = 0;
  for (const t of rows) {
    if (direction(t) === "credit") credit += t.amount;
    else debit += t.amount;
  }
  return { debit, credit, count: rows.length, net: credit - debit };
}

export type StatementRow = Transaction & { balanceAfter: number };

/**
 * Attaches a running balance to each row (newest first). Only successful
 * transactions move the balance; failed/pending/processing entries carry the
 * balance forward unchanged.
 */
export function withBalances(rows: Transaction[], closingBalance: number) {
  let running = closingBalance;
  const out: StatementRow[] = rows.map((t) => {
    const row = { ...t, balanceAfter: running } as StatementRow;
    if (t.status === "success") {
      running += direction(t) === "credit" ? -t.amount : t.amount;
    }
    return row;
  });
  return { rows: out, openingBalance: running, closingBalance };
}

export function fmtDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
export function fmtTime(ms: number) {
  return new Date(ms).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
}

const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

/** CSV containing every field, for the given (already filtered) rows. */
export function buildStatementCsv(
  rows: Transaction[],
  account: MyAccount,
  meta: { filterLabel: string; range: StatementRange },
): string {
  const totals = statementTotals(rows);
  const lines: string[] = [];
  lines.push(esc("ACCOUNT STATEMENT"));
  lines.push(esc("TEST / SIMULATED TRANSACTION RECORDS · NOT BANK CONFIRMED · NO ACTUAL BANK OR UPI TRANSFER WAS MADE"));
  lines.push(esc(`Account holder: ${account.holderName}`));
  lines.push(esc(`Account: ${account.bankName} ${maskAccount(account.accountNumber)}`));
  lines.push(esc(`Filter: ${meta.filterLabel}`));
  lines.push(esc(`Period: ${meta.range.from || "beginning"} to ${meta.range.to || "today"}`));
  lines.push(esc(`Generated: ${fmtDate(Date.now())} ${fmtTime(Date.now())}`));
  lines.push(
    esc(
      `Transactions: ${totals.count} · Debit ${formatINR(totals.debit)} · Credit ${formatINR(totals.credit)}`,
    ),
  );
  lines.push("");
  lines.push(
    [
      "Date",
      "Time",
      "Transaction Type",
      "Debit/Credit",
      "Amount (INR)",
      "Debit (INR)",
      "Credit (INR)",
      "Name",
      "Bank",
      "Account (masked)",
      "UPI ID",
       "Simulated UTR / reference",
       "App transaction reference",
      "Status",
      "Payment Mode",
      "Remarks",
    ]
      .map(esc)
      .join(","),
  );
  for (const t of rows) {
    const credit = direction(t) === "credit";
    lines.push(
      [
        fmtDate(t.createdAt),
        fmtTime(t.createdAt),
        t.type === "received" ? "Money Received" : "Money Sent",
        directionLabel(t),
        `${directionSign(t)}${t.amount.toFixed(2)}`,
        credit ? "" : t.amount.toFixed(2),
        credit ? t.amount.toFixed(2) : "",
        t.beneficiaryName,
        t.bankName || "-",
        t.accountNumber ? maskAccount(t.accountNumber) : "-",
        t.upiId ?? "-",
        t.utr,
        t.txnId,
        statusUi(t.status).label,
        txnMode(t),
        t.note ?? "",
      ]
        .map(esc)
        .join(","),
    );
  }
  return lines.join("\r\n");
}

export function downloadStatementCsv(csv: string, name = "statement") {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Statement-${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

