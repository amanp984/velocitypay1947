import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, Download, FileText } from "lucide-react";
import { formatINR, maskAccount, usePrimaryAccount, useTransactions } from "@/lib/upi-store";
import {
  buildStatementCsv,
  downloadStatementCsv,
  filterStatement,
  statementTotals,
  STATEMENT_FILTERS,
  type StatementFilter,
} from "@/lib/statement";
import { CREDIT_COLOR, DEBIT_COLOR, direction, directionLabel, directionSign, statusUi, txnMode } from "@/lib/txn-status";
import { toast } from "sonner";

export const Route = createFileRoute("/statement")({
  head: () => ({
    meta: [
      { title: "Account Statement — FreedomPay" },
      { name: "description", content: "View and download a complete statement of every simulated transaction." },
      { property: "og:title", content: "Account Statement — FreedomPay" },
      { property: "og:description", content: "View and download a complete statement of every simulated transaction." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StatementPage,
});

function StatementPage() {
  const account = usePrimaryAccount();
  const all = useTransactions();
  const [filter, setFilter] = useState<StatementFilter>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const rows = useMemo(() => filterStatement(all, filter, { from, to }), [all, filter, from, to]);
  const totals = statementTotals(rows);
  const filterLabel = STATEMENT_FILTERS.find((f) => f.key === filter)?.label ?? "All";

  const download = () => {
    if (rows.length === 0) {
      toast.error("No transactions match these filters");
      return;
    }
    const csv = buildStatementCsv(rows, account, { filterLabel, range: { from, to } });
    downloadStatementCsv(csv, filterLabel.toLowerCase().replace(/\s+/g, "-"));
    toast.success("Statement downloaded");
  };

  return (
    <div className="app-screen min-h-[100dvh] bg-background">
      <div className="mx-auto w-full max-w-full overflow-x-hidden">
        <div className="header-gap screen-pad pb-3 pt-safe">
          <div className="flex min-w-0 items-center gap-2">
            <Link to="/balance" aria-label="Back" className="-ml-1 grid h-9 w-9 place-items-center rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="min-w-0 truncate text-lg font-bold">Account Statement</h1>
          </div>
        </div>

        <div className="screen-pad grid gap-4 pb-10">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <FileText className="h-4 w-4" /> {account.bankName} • {maskAccount(account.accountNumber)}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">{account.holderName}</div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <Stat label="Entries" value={String(totals.count)} />
              <Stat label="Debit" value={formatINR(totals.debit)} color={DEBIT_COLOR} />
              <Stat label="Credit" value={formatINR(totals.credit)} color={CREDIT_COLOR} />
            </div>
          </div>

          <div className="rounded-xl border border-dashed border-warning/60 bg-warning-surface px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-warning">
            Demo / simulation statement — not a bank-issued document
          </div>

          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 no-scrollbar">
            {STATEMENT_FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                  filter === f.key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-muted-foreground">
              From
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              />
            </label>
            <label className="text-xs text-muted-foreground">
              To
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground"
              />
            </label>
          </div>

          <button
            onClick={download}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary py-3 font-semibold text-primary-foreground"
          >
            <Download className="h-4 w-4" /> Download Statement
          </button>

          <div className="grid gap-2">
            {rows.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No transactions for this selection.
              </div>
            )}
            {rows.map((t) => {
              const sui = statusUi(t.status);
              const credit = direction(t) === "credit";
              const dt = new Date(t.createdAt);
              return (
                <Link
                  key={t.id}
                  to="/history/$txnId"
                  params={{ txnId: t.id }}
                  className="block rounded-2xl border border-border bg-card p-3"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold">{t.beneficiaryName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} ·{" "}
                        {dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}
                      </div>
                      <div className="truncate text-[11px] text-muted-foreground">
                        {directionLabel(t)} · {txnMode(t)} · UTR {t.utr}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold tabular-nums" style={{ color: credit ? CREDIT_COLOR : DEBIT_COLOR }}>
                        {directionSign(t)}
                        {formatINR(t.amount)}
                      </div>
                      <span
                        className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: sui.tint, color: sui.color }}
                      >
                        {sui.label}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-xl bg-muted/60 px-2 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="truncate text-sm font-bold" style={color ? { color } : undefined}>
        {value}
      </div>
    </div>
  );
}
