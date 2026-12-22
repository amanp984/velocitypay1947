import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { formatINR, maskAccount, usePrimaryAccount, useTransactions } from "@/lib/upi-store";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import {
  buildStatementCsv,
  downloadStatementCsv,
  filterStatement,
  statementTotals,
  withBalances,
  STATEMENT_FILTERS,
  type StatementFilter,
} from "@/lib/statement";
import { CREDIT_COLOR, DEBIT_COLOR, direction, directionLabel, directionSign, statusUi, txnMode } from "@/lib/txn-status";
import { toast } from "sonner";
import { useAppSettings } from "@/lib/app-settings";
import { isPaytmGloballyActive } from "@/lib/active-interface";
import { PaytmBrand } from "@/components/upi/PaytmInterface";

export const Route = createFileRoute("/statement")({
  head: () => ({
    meta: [
      { title: "Account Statement — FreedomPay" },
      { name: "description", content: "Download your account statement as a formatted PDF or an Excel-ready CSV file." },
      { property: "og:title", content: "Account Statement — FreedomPay" },
      { property: "og:description", content: "Download your account statement as a formatted PDF or an Excel-ready CSV file." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StatementPage,
});

function StatementPage() {
  const settings = useAppSettings();
  const paytm = isPaytmGloballyActive(settings);
  const account = usePrimaryAccount();
  const all = useTransactions();
  const [filter, setFilter] = useState<StatementFilter>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState<"csv" | "pdf" | null>(null);

  const rows = useMemo(() => filterStatement(all, filter, { from, to }), [all, filter, from, to]);
  const totals = statementTotals(rows);
  const { openingBalance, closingBalance } = withBalances(rows, account.balance);
  const filterLabel = STATEMENT_FILTERS.find((f) => f.key === filter)?.label ?? "All";
  const slug = filterLabel.toLowerCase().replace(/\s+/g, "-");
  const bank = useBankRecord(account.bankId);

  const guard = () => {
    if (rows.length === 0) {
      toast.error("No transactions match these filters");
      return false;
    }
    return true;
  };

  const doCsv = () => {
    if (!guard() || busy) return;
    setBusy("csv");
    try {
      downloadStatementCsv(buildStatementCsv(rows, account, { filterLabel, range: { from, to } }), slug);
      toast.success("CSV statement downloaded");
    } finally {
      setBusy(null);
    }
  };

  const doPdf = async () => {
    if (!guard() || busy) return;
    setBusy("pdf");
    try {
      const { downloadStatementPdf } = await import("@/lib/statement-pdf");
      await downloadStatementPdf(rows, account, { filterLabel, range: { from, to } }, slug);
      toast.success("PDF statement downloaded");
    } catch (e) {
      console.error(e);
      toast.error("Could not generate the PDF");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="app-screen min-h-[100dvh] bg-background">
      <div className="mx-auto w-full max-w-full overflow-x-hidden">
        {paytm && <div className="screen-pad pb-2 pt-3"><PaytmBrand settings={settings} compact /><p className="mt-2 text-center text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Saved demo records · not a bank statement</p></div>}
        <div className="header-gap screen-pad pb-3 pt-safe">
          <div className="flex min-w-0 items-center gap-2">
            <Link to="/balance" aria-label="Back" className="-ml-1 grid h-9 w-9 place-items-center rounded-full">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <h1 className="min-w-0 truncate text-lg font-bold">Statement Export</h1>
          </div>
        </div>

        <div className="screen-pad grid gap-4 pb-12">
          <p className="rounded-xl border border-dashed border-border px-3 py-2 text-center text-[10px] font-bold text-muted-foreground">
            TEST / SIMULATED TRANSACTION RECORDS · NOT BANK CONFIRMED
          </p>
          {/* Account summary card */}
          <div className="rounded-3xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-3">
              {bank && <BankLogo bank={bank} size="md" />}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{account.holderName}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {account.bankName} • {maskAccount(account.accountNumber)}
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Stat label="Opening balance" value={formatINR(openingBalance)} />
              <Stat label="Closing balance" value={formatINR(closingBalance)} />
              <Stat label="Total debits" value={formatINR(totals.debit)} color={DEBIT_COLOR} />
              <Stat label="Total credits" value={formatINR(totals.credit)} color={CREDIT_COLOR} />
            </div>
            <div className="mt-2 rounded-xl bg-muted/50 px-3 py-2 text-center text-[11px] font-semibold text-muted-foreground">
              {totals.count} transaction{totals.count === 1 ? "" : "s"} in selection
            </div>
          </div>

          {/* Period + type */}
          <div className="rounded-3xl border border-border bg-card p-4 shadow-sm">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Statement period</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="text-[11px] text-muted-foreground">
                From
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
              <label className="text-[11px] text-muted-foreground">
                To
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                />
              </label>
            </div>
            <div className="mt-4 text-xs font-bold uppercase tracking-wider text-muted-foreground">Include</div>
            <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 no-scrollbar">
              {STATEMENT_FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    filter === f.key ? "bg-primary text-primary-foreground shadow-sm" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Export options */}
          <div className="grid gap-3">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Choose a format</div>
            <ExportCard
              icon={<FileSpreadsheet className="h-6 w-6" />}
              title="Download CSV"
              subtitle="Spreadsheet file — opens in Excel, Google Sheets or Numbers"
              meta="All fields · Debit / Credit columns"
              busy={busy === "csv"}
              onClick={doCsv}
              tone="csv"
            />
            <ExportCard
              icon={<FileText className="h-6 w-6" />}
              title="Download PDF"
              subtitle="Formatted statement with header, summary and running balance"
              meta="Print-ready · Paginated"
              busy={busy === "pdf"}
              onClick={doPdf}
              tone="pdf"
            />
          </div>

          {/* Preview list */}
          <div className="grid gap-2">
            <div className="mt-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Included transactions
            </div>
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
                  className="block rounded-2xl border border-border bg-card p-3 shadow-sm"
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

function ExportCard({
  icon,
  title,
  subtitle,
  meta,
  busy,
  onClick,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  meta: string;
  busy: boolean;
  onClick: () => void;
  tone: "csv" | "pdf";
}) {
  const tint = tone === "csv" ? CREDIT_COLOR : DEBIT_COLOR;
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="group w-full rounded-3xl border border-border bg-card p-4 text-left shadow-sm transition active:scale-[0.99] disabled:opacity-70"
    >
      <div className="flex items-center gap-3">
        <span
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
          style={{ backgroundColor: `${tint}1a`, color: tint }}
        >
          {busy ? <Loader2 className="h-6 w-6 animate-spin" /> : icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-sm font-bold">
            {title}
            <Download className="h-3.5 w-3.5 opacity-50" />
          </span>
          <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">{subtitle}</span>
          <span className="mt-1.5 inline-block rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
            {meta}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
      </div>
    </button>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-2xl bg-muted/50 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="truncate text-sm font-bold" style={color ? { color } : undefined}>
        {value}
      </div>
    </div>
  );
}
