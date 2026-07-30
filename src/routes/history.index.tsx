import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { formatINR, useTransactions, type Transaction } from "@/lib/upi-store";
import { getBankByName } from "@/lib/banks";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { statusMeta } from "@/lib/screen-config";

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

function History() {
  const settings = useAppSettings();
  const txns = useTransactions();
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
  const sc = settings.screens;
  const L = sc.labels;
  const tpl = sc.historyTemplate;
  const on = (id: string) => sc.historySections.find((s) => s.id === id)?.enabled ?? true;

  const filtered = txns.filter((t) => {
    if (q && !t.beneficiaryName.toLowerCase().includes(q.toLowerCase())) return false;
    if (active === "Sent" && t.type !== "sent") return false;
    if (active === "Received" && t.type !== "received") return false;
    if (active && ["Success", "Pending", "Processing", "Failed"].includes(active) && t.status !== active.toLowerCase())
      return false;
    return true;
  });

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
