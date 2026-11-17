import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, SlidersHorizontal, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { formatINR, maskAccount, useTransactions, type Transaction } from "@/lib/upi-store";
import { getBankByName } from "@/lib/banks";
import { useBankRecord } from "@/hooks/use-bank-record";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { statusMeta } from "@/lib/screen-config";
import { groupTransactionsByMonth } from "@/lib/pure-phone-history";
import { PhonePeHistory } from "@/components/upi/PhonePeInterface";

export const Route = createFileRoute("/history/")({
  head: () => ({
    meta: [
      { title: "Transaction History — FreedomPay" },
      { name: "description", content: "Search and review every UPI payment with status, UTR and receipt details." },
      { property: "og:title", content: "Transaction History — FreedomPay" },
      { property: "og:description", content: "Search and review every UPI payment with status, UTR and receipt details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: History,
});

const FILTERS = ["Sent", "Received", "Success", "Pending", "Processing", "Failed"] as const;

function exportTransactions(transactions: Transaction[]) {
  const headers = ["Date", "Name", "Description", "Type", "Status", "Amount", "Transaction ID", "Reference"];
  const rows = transactions.map((txn) => [
    new Date(txn.createdAt).toISOString(), txn.beneficiaryName,
    txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : txn.bankName),
    txn.type, txn.status, txn.amount.toFixed(2), txn.txnId, txn.utr,
  ]);
  const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "payflow-demo-transactions.csv";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function History() {
  const settings = useAppSettings();
  const txns = useTransactions();
  if (settings.uiPreset === "phone-pe" && settings.phonePeConfig.enabled) return settings.phonePeConfig.sections.history ? <PhonePeHistory settings={settings} txns={txns} /> : <MobileShell><div className="p-8 text-center text-sm text-muted-foreground">History is disabled in PHONE PE settings.</div></MobileShell>;
  return <HistoryScreenRenderer settings={settings} txns={txns} />;
}

/** Exported for the admin Interface Designer live preview. */
export function HistoryScreenRenderer({
  settings,
  txns,
  previewMode = false,
}: {
  settings: AppSettings;
  txns: Transaction[];
  previewMode?: boolean;
}) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const sc = settings.screens;
  const L = sc.labels;
  const tpl = sc.historyTemplate;
  const on = (id: string) => sc.historySections.find((s) => s.id === id)?.enabled ?? true;

  const filtered = txns.filter((t) => {
    const searchable = [t.beneficiaryName, t.bankName, t.upiId, t.accountNumber, t.note, t.utr, t.txnId].filter(Boolean).join(" ").toLowerCase();
    const matchesSearch = settings.uiPreset === "naaavii" || settings.uiPreset === "pure-phone-style"
      ? searchable.includes(q.toLowerCase())
      : t.beneficiaryName.toLowerCase().includes(q.toLowerCase());
    if (q && !matchesSearch) return false;
    if (active === "Sent" && t.type !== "sent") return false;
    if (active === "Received" && t.type !== "received") return false;
    if (active && ["Success", "Pending", "Processing", "Failed"].includes(active) && t.status !== active.toLowerCase())
      return false;
    return true;
  });

  if (settings.uiPreset === "naaavii" || settings.uiPreset === "pure-phone-style") {
    return <NaaaviiHistory txns={txns} filtered={filtered} query={q} setQuery={setQ} active={active} setActive={setActive} filtersOpen={filtersOpen} setFiltersOpen={setFiltersOpen} preset={settings.uiPreset} />;
  }

  const search = (
    <div className="relative">
      <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={L.searchPlaceholder}
        className="w-full rounded-2xl border border-border bg-background py-3 pl-10 pr-3 text-sm outline-none focus:border-bank"
      />
    </div>
  );

  const filters = (
    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
      <button className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border" aria-label="Filters">
        <SlidersHorizontal className="h-3.5 w-3.5" />
      </button>
      <span className="mx-1 h-5 w-px bg-border" />
      {FILTERS.map((f) => (
        <button
          key={f}
          onClick={() => setActive(active === f ? null : f)}
          className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
            active === f ? "border-foreground bg-foreground text-background" : "border-border bg-background"
          }`}
        >
          {f}
        </button>
      ))}
    </div>
  );

  const row = (t: Transaction) => {
    const bank = getBankByName(t.bankName);
    const dt = new Date(t.createdAt);
    const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
    const date = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
    const meta = statusMeta(t.status);
    return (
      <Link
        to="/history/$txnId"
        params={{ txnId: t.id }}
        className={`flex items-center gap-3 active:bg-muted/40 ${tpl === "h5" ? "px-3 py-2.5" : "px-4 py-3"}`}
      >
        {tpl !== "h5" && <BankLogo bank={bank} size="md" />}
        <div className="min-w-0 flex-1 pr-2">
          <div className={`truncate font-semibold leading-tight ${tpl === "h4" ? "text-base" : "text-sm"}`}>
            {t.beneficiaryName}
          </div>
          {t.upiId && <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{t.upiId}</div>}
          <div className="mt-0.5 text-[11px] text-muted-foreground">{date} · {time}</div>
          <span className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.tone}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} /> {meta.label}
          </span>
        </div>
        <div
          className={`shrink-0 text-right font-semibold tabular-nums ${tpl === "h4" ? "text-lg" : "text-sm"} ${
            t.type === "sent" ? "text-foreground" : "text-success"
          }`}
        >
          {t.type === "sent" ? "−" : "+"}
          {formatINR(t.amount)}
        </div>
      </Link>
    );
  };

  const list =
    filtered.length === 0 ? (
      <div className="mt-8 text-center text-sm text-muted-foreground">No transactions yet.</div>
    ) : tpl === "h2" ? (
      <ul className="space-y-2">
        {filtered.map((t) => (
          <li key={t.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
            {row(t)}
          </li>
        ))}
      </ul>
    ) : tpl === "h3" ? (
      <div className="space-y-4">
        {Object.entries(
          filtered.reduce<Record<string, Transaction[]>>((acc, t) => {
            const k = new Date(t.createdAt).toDateString();
            (acc[k] ||= []).push(t);
            return acc;
          }, {}),
        ).map(([day, items]) => (
          <div key={day}>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{day}</p>
            <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
              {items.map((t) => (
                <li key={t.id}>{row(t)}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    ) : (
      <ul
        className={
          tpl === "h5"
            ? "divide-y divide-border"
            : "divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card"
        }
      >
        {filtered.map((t) => (
          <li key={t.id}>{row(t)}</li>
        ))}
      </ul>
    );

  const banner = settings.banner.showOnHistory ? <PromoBanner config={settings.banner} /> : null;

  const blocks: Record<string, React.ReactNode> = { search, filters, banner, list };

  const body = (
    <div className="space-y-3 px-5 pb-10">
      {sc.historySections.map((s) => (on(s.id) && blocks[s.id] ? <div key={s.id}>{blocks[s.id]}</div> : null))}
    </div>
  );

  if (previewMode) {
    return (
      <div className="bg-background">
        <div className="px-5 pb-3 pt-4 text-lg font-bold">{L.historyTitle}</div>
        {body}
      </div>
    );
  }

  return (
    <MobileShell>
      <TopBar title={L.historyTitle} />
      {body}
    </MobileShell>
  );
}

function NaaaviiHistory({
  txns, filtered, query, setQuery, active, setActive, filtersOpen, setFiltersOpen, preset,
}: {
  txns: Transaction[];
  filtered: Transaction[];
  query: string;
  setQuery: (value: string) => void;
  active: string | null;
  setActive: (value: string | null) => void;
  filtersOpen: boolean;
  setFiltersOpen: (value: boolean) => void;
  preset: string;
}) {
  if (preset === "pure-phone-style") {
    return <PurePhoneHistory txns={txns} filtered={filtered} query={query} setQuery={setQuery} active={active} setActive={setActive} filtersOpen={filtersOpen} setFiltersOpen={setFiltersOpen} />;
  }
  const groups = filtered.reduce<Record<string, Transaction[]>>((acc, txn) => {
    const date = new Date(txn.createdAt);
    const month = date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
    (acc[month] ??= []).push(txn);
    return acc;
  }, {});
  const orderedGroups = Object.entries(groups).sort(([, itemsA], [, itemsB]) => (itemsB[0]?.createdAt ?? 0) - (itemsA[0]?.createdAt ?? 0));
  for (const [, items] of orderedGroups) items.sort((left, right) => right.createdAt - left.createdAt);

  return (
    <MobileShell>
      <main className={`${preset === "pure-phone-style" ? "pure-phone-page" : "naaavii-page"} min-h-screen pb-28`}>
        <div className="px-5 pb-4 pt-7">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold">{preset === "pure-phone-style" ? "History" : "Transaction history"}</h1>
            {preset === "pure-phone-style" && <Button variant="outline" size="sm" onClick={() => exportTransactions(filtered)} className="shrink-0 gap-1.5 rounded-full"><Download className="h-4 w-4" /> My Statements</Button>}
          </div>
          <div className="mt-5 flex items-center gap-2">
            <label className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions" aria-label="Search transactions" className="h-12 w-full rounded-lg border border-border bg-background pl-10 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
            <Button variant="ghost" size="icon" aria-label="Filter transactions" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)} className="h-11 w-11 shrink-0 rounded-full bg-muted/50">
              <SlidersHorizontal className="h-5 w-5" />
            </Button>
            {preset !== "pure-phone-style" && <Button variant="ghost" size="icon" aria-label="Download transaction history" onClick={() => exportTransactions(filtered)} className="h-11 w-11 shrink-0 rounded-full bg-muted/50">
              <Download className="h-5 w-5" />
            </Button>}
          </div>
          {filtersOpen && <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">{FILTERS.map((filter) => <button key={filter} onClick={() => setActive(active === filter ? null : filter)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${active === filter ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>{filter}</button>)}</div>}
        </div>

        {txns.length > 0 && <div className="border-y border-border bg-muted/60 px-5 py-2.5 text-xs text-muted-foreground">DEMO TRANSACTIONS · No actual bank or UPI transfers</div>}

        {filtered.length === 0 ? <div className="px-5 py-16 text-center text-sm text-muted-foreground">No transactions found.</div> : (
          <div className="space-y-4 px-4 pt-4">
            {orderedGroups.map(([month, items]) => {
              const total = items.reduce((sum, item) => sum + item.amount, 0);
              return <section key={month}>
                <div className="mb-2 flex items-center justify-between gap-3 px-1">
                  <h2 className="text-sm font-bold">{month}</h2>
                  <span className="shrink-0 text-sm font-bold tabular-nums">{formatINR(total)}</span>
                </div>
                <ul className="divide-y divide-border overflow-hidden rounded-[var(--radius-card)] border border-border bg-card">
                  {items.map((txn) => <li key={txn.id}><NaaaviiHistoryRow txn={txn} /></li>)}
                </ul>
              </section>;
            })}
          </div>
        )}
      </main>
    </MobileShell>
  );
}

function PurePhoneHistory({
  txns, filtered, query, setQuery, active, setActive, filtersOpen, setFiltersOpen,
}: {
  txns: Transaction[];
  filtered: Transaction[];
  query: string;
  setQuery: (value: string) => void;
  active: string | null;
  setActive: (value: string | null) => void;
  filtersOpen: boolean;
  setFiltersOpen: (value: boolean) => void;
}) {
  const groups = groupTransactionsByMonth(filtered);
  return (
    <MobileShell>
      <main className="pure-phone-page min-h-screen bg-background pb-28">
        <header className="px-5 pb-4 pt-7">
          <div className="flex items-center justify-between gap-3">
            <h1 className="min-w-0 text-2xl font-bold">History</h1>
            <Button variant="outline" size="sm" onClick={() => exportTransactions(filtered)} className="shrink-0 gap-1.5 rounded-full">
              <Download className="h-4 w-4" aria-hidden="true" /> My Statements
            </Button>
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-full bg-primary/5 px-4">
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" aria-label="Search transactions" className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
            <span className="h-7 w-px shrink-0 bg-border" />
            <Button variant="ghost" size="icon" aria-label="Filter transactions" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)} className="h-10 w-10 shrink-0 rounded-full">
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
          {filtersOpen && <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">{FILTERS.map((filter) => <Button key={filter} variant={active === filter ? "default" : "outline"} size="sm" onClick={() => setActive(active === filter ? null : filter)} className="shrink-0 rounded-full">{filter}</Button>)}</div>}
        </header>

        {txns.length > 0 && <div className="border-y border-border bg-muted/30 px-5 py-2 text-[10px] font-semibold tracking-wide text-muted-foreground">SIMULATED DEMO TRANSACTIONS · NOT BANK CONFIRMED</div>}
        {filtered.length === 0 ? <p className="px-5 py-16 text-center text-sm text-muted-foreground">{query || active ? "No transactions match your search." : "No saved transactions yet."}</p> : (
          <div>
            {groups.map((group) => <section key={group.key}>
              <div className="flex items-center justify-between gap-3 border-y border-border bg-muted/20 px-5 py-3.5">
                <h2 className="min-w-0 truncate text-sm font-medium text-muted-foreground">{group.label}</h2>
                <span className="shrink-0 text-right text-base font-medium tabular-nums">{formatINR(group.total)}</span>
              </div>
              <ul className="divide-y divide-border">
                {group.transactions.map((txn) => <li key={txn.id}><PurePhoneHistoryRow txn={txn} /></li>)}
              </ul>
            </section>)}
          </div>
        )}
      </main>
    </MobileShell>
  );
}

function PurePhoneHistoryRow({ txn }: { txn: Transaction }) {
  const catalogBank = getBankByName(txn.bankName);
  const bank = useBankRecord(txn.bankId) ?? useBankRecord(catalogBank?.id) ?? catalogBank;
  const senderCatalog = getBankByName(txn.fromBankName);
  const senderBank = useBankRecord(txn.fromBankId) ?? useBankRecord(senderCatalog?.id) ?? senderCatalog;
  const date = new Date(txn.createdAt);
  const status = statusMeta(txn.status);
  const identifier = txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : txn.bankName || "Transaction");

  return <Link to="/history/$txnId" params={{ txnId: txn.id }} aria-label={`${txn.beneficiaryName}, ${formatINR(txn.amount)}, ${status.label}`} className="pure-phone-transition grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 hover:bg-muted/30">
    <BankLogo bank={bank} size="md" />
    <span className="min-w-0">
      <span className="block text-[11px] text-muted-foreground">{txn.type === "received" ? "Payment from" : "Paid to"}</span>
      <span className="block truncate text-base font-medium">{txn.beneficiaryName}</span>
      <span className="block truncate text-xs text-muted-foreground">{identifier}</span>
      <span className="mt-1 block text-[11px] text-muted-foreground">{date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}</span>
      {txn.type === "sent" && <span className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">Debited from <BankLogo bank={senderBank} size="sm" /> <span className="truncate">{txn.fromAccountMasked || senderBank?.name || "account"}</span></span>}
    </span>
    <span className="min-w-[5.75rem] shrink-0 text-right">
      <span className={`block text-base font-bold tabular-nums ${txn.type === "received" ? "text-success" : "text-foreground"}`}>{txn.type === "received" ? "+" : ""}{formatINR(txn.amount)}</span>
      <span className={`mt-1 inline-flex items-center justify-end gap-1 text-[11px] font-medium ${status.tone}`}><span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />{status.label}</span>
    </span>
  </Link>;
}

function NaaaviiHistoryRow({ txn }: { txn: Transaction }) {
  const bank = getBankByName(txn.bankName);
  const bankById = useBankRecord(txn.bankId);
  const bankByName = useBankRecord(bank?.id);
  const liveBank = bankById ?? bankByName;
  const meta = statusMeta(txn.status);
  const date = new Date(txn.createdAt);
  const payIdentifier = txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : txn.bankName);
  return (
    <Link to="/history/$txnId" params={{ txnId: txn.id }} className="naaavii-transition flex min-w-0 items-start gap-3 px-4 py-4 hover:bg-muted/30">
      <BankLogo bank={liveBank ?? bank} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{txn.beneficiaryName}</span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">{txn.note || payIdentifier || "UPI payment"}</span>
        <span className="mt-2 block text-[11px] text-muted-foreground">{date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}</span>
        {txn.type === "sent" && (txn.fromBankName || txn.fromAccountMasked) && <span className="mt-1 block truncate text-[10px] text-muted-foreground">Debited from {txn.fromBankName || "account"}{txn.fromAccountMasked ? ` · ${txn.fromAccountMasked}` : ""}</span>}
        <span className={`mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold ${meta.tone}`}><span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />{meta.label}</span>
      </span>
      <span className={`shrink-0 pt-0.5 text-right text-sm font-bold tabular-nums ${txn.type === "received" ? "text-success" : "text-foreground"}`}>{txn.type === "received" ? "+" : "−"}{formatINR(txn.amount)}</span>
    </Link>
  );
}
