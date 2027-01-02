import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, SlidersHorizontal, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { formatINR, maskAccount, useAccounts, useTransactions, type Transaction } from "@/lib/upi-store";
import { getBankByName } from "@/lib/banks";
import { useBankRecord } from "@/hooks/use-bank-record";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { statusMeta } from "@/lib/screen-config";
import { groupTransactionsByMonth } from "@/lib/pure-phone-history";
import { PhonePeHistory } from "@/components/upi/PhonePeInterface";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { resolveTransactionInterface } from "@/lib/transaction-interface";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";
import { maskUpiId } from "@/lib/upi-recipient";
import { PaytmHistoryScreen } from "@/components/upi/PaytmInterface";
import { fontFamily, SHADOWS, type TrxnIntPreset, type TrxnIntPresetKey, type TrxnIntStyle } from "@/lib/trxn-int";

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
  const headers = ["Date", "Name", "Description", "Type", "Status", "Amount", "App transaction reference", "Simulated UTR / reference"];
  const rows = transactions.map((txn) => [
    new Date(txn.createdAt).toISOString(), txn.beneficiaryName,
    txn.upiId ? maskUpiId(txn.upiId) : txn.accountNumber ? maskAccount(txn.accountNumber) : txn.bankName,
    txn.type, txn.status, txn.amount.toFixed(2), txn.txnId, txn.utr,
  ]);
  const csv = [["SIMULATED TRANSACTIONS · NOT BANK CONFIRMED"], headers, ...rows].map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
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
  const accounts = useAccounts();
  const target = resolveTransactionInterface(settings.transactionInterface, settings.trxnInt.active);
  if (isPaytmGloballyActive(settings)) return <PaytmHistoryScreen settings={settings} transactions={txns} />;
  if (isPhonePeGloballyActive(settings)) return settings.phonePeConfig.sections.history ? <PhonePeHistory settings={settings} txns={txns} accounts={accounts} /> : <MobileShell><div className="p-8 text-center text-sm text-muted-foreground">History is disabled in PHONE PE settings.</div></MobileShell>;
  if (settings.trxnInt.enabled) {
    if (target.kind === "phone-pe") return settings.phonePeConfig.sections.history ? <PhonePeHistory settings={settings} txns={txns} accounts={accounts} /> : <MobileShell><div className="p-8 text-center text-sm text-muted-foreground">History is disabled in PHONE PE settings.</div></MobileShell>;
    if (target.kind === "naaavii") return <HistoryScreenRenderer settings={{ ...settings, uiPreset: target.purePhoneStyle ? "pure-phone-style" : "naaavii" }} txns={txns} />;
    return <TrxnIntHistory settings={settings} txns={txns} presetKey={target.presetKey} />;
  }
  return <HistoryScreenRenderer settings={{ ...settings, uiPreset: "classic" }} txns={txns} />;
}

export function TrxnIntHistory({ settings, txns, presetKey, previewMode = false }: { settings: AppSettings; txns: Transaction[]; presetKey: TrxnIntPresetKey; previewMode?: boolean }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const selected = settings.trxnInt.presets[presetKey];
  const style = selected.style;
  const filtered = txns.filter((txn) => {
    const searchable = [txn.beneficiaryName, txn.bankName, txn.upiId, txn.accountNumber, txn.note, txn.utr, txn.txnId, txn.fromBankName, txn.fromAccountMasked].filter(Boolean).join(" ").toLowerCase();
    if (query && !searchable.includes(query.toLowerCase())) return false;
    if (active === "Sent" && txn.type !== "sent") return false;
    if (active === "Received" && txn.type !== "received") return false;
    if (["Success", "Pending", "Processing", "Failed"].includes(active ?? "") && txn.status !== active?.toLowerCase()) return false;
    return true;
  });
  const groups = groupTransactionsByMonth(filtered);

  return <div className={`app-screen trxn-int-history ${previewMode ? "app-screen-preview" : ""} min-h-screen w-full flex justify-center`} style={{ backgroundColor: style.bg, color: style.textColor }}>
    <main className="trxn-int-history-main min-h-screen w-full max-w-md pb-28" style={{ backgroundColor: style.bg, fontFamily: fontFamily(style.titleFont), fontSize: style.bodySize }}>
      <header className="trxn-int-history-header px-4 pb-4 pt-0" style={{ backgroundColor: style.headerBg }}>
        <AppBrandingLockup settings={settings} background={false} foregroundColor={style.textColor} className="mb-2" />
        <div className="flex items-center justify-between gap-3">
          <h1 className="min-w-0 text-xl font-bold">{settings.screens.labels.historyTitle || "History"}</h1>
          <Button variant="outline" size="sm" onClick={() => exportTransactions(filtered)} className="shrink-0" style={{ borderColor: style.accent, color: style.accent }}>My Statements <Download className="h-4 w-4" /></Button>
        </div>
        <label className="trxn-int-history-search mt-4 flex items-center gap-2 rounded-md border px-3" style={{ backgroundColor: style.cardBg, borderColor: `${style.mutedColor}55` }}>
          <Search className="h-4 w-4 shrink-0" style={{ color: style.mutedColor }} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={settings.screens.labels.searchPlaceholder || "Search transactions"} aria-label="Search transactions" className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" />
          <Button type="button" variant="ghost" size="icon" aria-label="Filter transactions" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)} className="shrink-0" style={{ color: style.accent }}><SlidersHorizontal className="h-4 w-4" /></Button>
        </label>
        {filtersOpen && <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">{FILTERS.map((filter) => <Button key={filter} type="button" variant={active === filter ? "default" : "outline"} size="sm" onClick={() => setActive(active === filter ? null : filter)} className={`trxn-int-history-filter shrink-0 ${active === filter ? "is-active" : ""}`} style={active === filter ? { backgroundColor: style.accent, borderColor: style.accent } : { borderColor: `${style.mutedColor}55`, color: style.textColor }}>{filter}</Button>)}</div>}
      </header>
      {txns.length > 0 && <div className="trxn-int-history-disclosure border-y px-4 py-2 text-[10px] font-semibold" style={{ backgroundColor: style.cardBg, borderColor: `${style.mutedColor}33`, color: style.mutedColor }}>SIMULATED TRANSACTIONS · NOT BANK CONFIRMED</div>}
      {groups.length === 0 ? <p className="trxn-int-history-muted px-5 py-16 text-center text-sm" style={{ color: style.mutedColor }}>{query || active ? "No transactions match your search." : "No saved transactions yet."}</p> : groups.map((group) => <section key={group.key}>
        <div className="trxn-int-history-group-header flex items-center justify-between gap-3 border-y px-4 py-3" style={{ backgroundColor: style.cardBg, borderColor: `${style.mutedColor}33` }}>
          <h2 className="min-w-0 truncate text-sm font-semibold">{group.label}</h2>
          {selected.visibility.amount && <span className="shrink-0 text-sm font-bold tabular-nums">{formatINR(group.total)}</span>}
        </div>
        <ul className="divide-y" style={{ borderColor: `${style.mutedColor}33` }}>
          {group.transactions.map((txn) => <li key={txn.id}><TrxnIntHistoryRow txn={txn} style={style} visibility={selected.visibility} previewMode={previewMode} /></li>)}
        </ul>
      </section>)}
    </main>
  </div>;
}

function TrxnIntHistoryRow({ txn, style, visibility, previewMode = false }: { txn: Transaction; style: TrxnIntStyle; visibility: TrxnIntPreset["visibility"]; previewMode?: boolean }) {
  const receiverFallback = getBankByName(txn.bankName);
  const receiverById = useBankRecord(txn.bankId);
  const receiverByName = useBankRecord(receiverFallback?.id);
  const receiverBank = receiverById ?? receiverByName ?? receiverFallback;
  const senderFallback = getBankByName(txn.fromBankName);
  const senderById = useBankRecord(txn.fromBankId);
  const senderByName = useBankRecord(senderFallback?.id);
  const senderBank = senderById ?? senderByName ?? senderFallback;
  const date = new Date(txn.createdAt);
  const status = statusMeta(txn.status);
  const receiverId = txn.upiId ? maskUpiId(txn.upiId) : txn.accountNumber ? maskAccount(txn.accountNumber) : txn.bankName;
  return <Link to="/history/$txnId" params={{ txnId: txn.id }} onClick={previewMode ? (event) => event.preventDefault() : undefined} className={`trxn-int-history-row grid ${visibility.receiverLogo ? "grid-cols-[2.5rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"} items-center gap-3 px-4 py-4`} style={{ backgroundColor: style.cardBg, color: style.textColor, gap: style.spacing, padding: style.padding, boxShadow: SHADOWS[style.shadow] }}>
    {visibility.receiverLogo && <BankLogo bank={receiverBank} size="md" />}
    <span className="min-w-0" style={{ textAlign: style.receiverAlign }}>
      <span className="trxn-int-history-muted block truncate text-[11px]" style={{ color: style.mutedColor }}>{txn.type === "received" ? "Payment from" : "Paid to"}</span>
      {visibility.receiverName && <span className="block truncate font-semibold">{txn.beneficiaryName}</span>}
      {(visibility.receiverAccount || visibility.receiverBank) && <span className="trxn-int-history-muted block truncate text-xs" style={{ color: style.mutedColor }}>{visibility.receiverBank ? receiverBank?.name ?? txn.bankName : ""}{visibility.receiverBank && visibility.receiverAccount ? " · " : ""}{visibility.receiverAccount ? receiverId : ""}</span>}
      {(visibility.date || visibility.time) && <span className="trxn-int-history-muted mt-1 block truncate text-[11px]" style={{ color: style.mutedColor }}>{visibility.date ? date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}{visibility.date && visibility.time ? " · " : ""}{visibility.time ? date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }) : ""}</span>}
      <span className="trxn-int-history-muted mt-1 block truncate text-[10px]" style={{ color: style.mutedColor }}>App reference · {txn.txnId}</span>
      {txn.type === "sent" && (visibility.senderBank || visibility.senderAccount) && <span className="trxn-int-history-muted mt-1 flex min-w-0 items-center gap-1.5 truncate text-[10px]" style={{ color: style.mutedColor }}>Debited from {visibility.senderLogo && <BankLogo bank={senderBank} size="sm" />} {visibility.senderBank ? txn.fromBankName || senderBank?.name || "Bank" : ""}{visibility.senderBank && visibility.senderAccount ? " · " : ""}{visibility.senderAccount ? txn.fromAccountMasked || "Account" : ""}</span>}
      {visibility.utr && txn.utr && <span className="block truncate text-[10px]" style={{ color: style.mutedColor }}>Reference {txn.utr}</span>}
    </span>
    <span className="min-w-[5.5rem] shrink-0 text-right">
      {visibility.amount && <span className="block font-bold tabular-nums" style={{ color: txn.type === "received" ? style.accent : style.textColor }}>{txn.type === "received" ? "+" : "−"}{formatINR(txn.amount)}</span>}
      {visibility.status && <span className={`mt-1 inline-flex items-center justify-end gap-1 text-[10px] font-semibold ${status.tone}`}><span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />{status.label}</span>}
    </span>
  </Link>;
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
    return <NaaaviiHistory settings={settings} txns={txns} filtered={filtered} query={q} setQuery={setQ} active={active} setActive={setActive} filtersOpen={filtersOpen} setFiltersOpen={setFiltersOpen} preset={settings.uiPreset} />;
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
        className={`transaction-list-row flex items-center gap-3 active:bg-muted/40 ${tpl === "h5" ? "px-3 py-2.5" : "px-4 py-3"}`}
      >
        {tpl !== "h5" && <BankLogo bank={bank} size="md" />}
        <div className="min-w-0 flex-1 pr-2">
          <div className={`truncate font-semibold leading-tight ${tpl === "h4" ? "text-base" : "text-sm"}`}>
            {t.beneficiaryName}
          </div>
          {t.upiId && <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{maskUpiId(t.upiId)}</div>}
          <div className="mt-0.5 text-[11px] text-muted-foreground">{date} · {time}</div>
      <div className="mt-0.5 truncate text-[10px] text-muted-foreground">App reference · {t.txnId}</div>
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
  settings, txns, filtered, query, setQuery, active, setActive, filtersOpen, setFiltersOpen, preset,
}: {
  settings: AppSettings;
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
    return <PurePhoneHistory settings={settings} txns={txns} filtered={filtered} query={query} setQuery={setQuery} active={active} setActive={setActive} filtersOpen={filtersOpen} setFiltersOpen={setFiltersOpen} />;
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
        <div className="px-5 pb-4 pt-0">
          <AppBrandingLockup settings={settings} background={false} className="mb-2" />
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
  settings, txns, filtered, query, setQuery, active, setActive, filtersOpen, setFiltersOpen,
}: {
  settings: AppSettings;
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
        <header className="px-5 pb-4 pt-0">
          <AppBrandingLockup settings={settings} background={false} className="mb-2" />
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
  const identifier = txn.upiId ? maskUpiId(txn.upiId) : txn.accountNumber ? maskAccount(txn.accountNumber) : txn.bankName || "Transaction";

  return <Link to="/history/$txnId" params={{ txnId: txn.id }} aria-label={`${txn.beneficiaryName}, ${formatINR(txn.amount)}, ${status.label}`} className="pure-phone-transition transaction-list-row grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 px-5 py-4 hover:bg-muted/30">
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
  const payIdentifier = txn.upiId ? maskUpiId(txn.upiId) : txn.accountNumber ? maskAccount(txn.accountNumber) : txn.bankName;
  return (
    <Link to="/history/$txnId" params={{ txnId: txn.id }} className="naaavii-transition transaction-list-row flex min-w-0 items-start gap-3 px-4 py-4 hover:bg-muted/30">
      <BankLogo bank={liveBank ?? bank} size="md" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{txn.beneficiaryName}</span>
        <span className="mt-1 block truncate text-xs text-muted-foreground">{txn.upiId ? payIdentifier : txn.note || payIdentifier || "UPI payment"}</span>
        {txn.upiId && txn.note && <span className="mt-1 block truncate text-[11px] text-muted-foreground">{txn.note}</span>}
        <span className="mt-2 block text-[11px] text-muted-foreground">{date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}</span>
        {txn.type === "sent" && (txn.fromBankName || txn.fromAccountMasked) && <span className="mt-1 block truncate text-[10px] text-muted-foreground">Debited from {txn.fromBankName || "account"}{txn.fromAccountMasked ? ` · ${txn.fromAccountMasked}` : ""}</span>}
        <span className={`mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold ${meta.tone}`}><span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />{meta.label}</span>
      </span>
      <span className={`shrink-0 pt-0.5 text-right text-sm font-bold tabular-nums ${txn.type === "received" ? "text-success" : "text-foreground"}`}>{txn.type === "received" ? "+" : "−"}{formatINR(txn.amount)}</span>
    </Link>
  );
}
