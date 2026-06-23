import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { formatINR, useTransactions } from "@/lib/upi-store";
import { getBankByName } from "@/lib/banks";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Transactions — PayFlow" }] }),
  component: History,
});

const FILTERS = ["Sent", "Received", "Failed", "Processing"] as const;

function History() {
  const txns = useTransactions();
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);

  const filtered = txns.filter((t) => {
    if (q && !t.beneficiaryName.toLowerCase().includes(q.toLowerCase())) return false;
    if (active === "Sent" && t.type !== "sent") return false;
    if (active === "Received" && t.type !== "received") return false;
    if (active === "Failed" && t.status !== "failed") return false;
    if (active === "Processing" && t.status !== "processing") return false;
    return true;
  });

  return (
    <MobileShell>
      <TopBar title="" showHelp />
      <div className="px-5">
        <h1 className="text-3xl font-extrabold tracking-tight">Transactions</h1>

        <div className="relative mt-5">
          <Search className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search contact"
            className="w-full rounded-2xl border border-border bg-background pl-10 pr-3 py-4 text-base outline-none focus:border-bank"
          />
        </div>

        <div className="mt-4 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button className="h-9 w-9 grid place-items-center rounded-full border border-border shrink-0">
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <span className="h-6 w-px bg-border mx-1" />
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setActive(active === f ? null : f)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${
                active === f ? "bg-foreground text-background border-foreground" : "border-border bg-background"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <h3 className="mt-7 text-sm text-muted-foreground">This Month</h3>

        {filtered.length === 0 ? (
          <div className="mt-8 text-center text-sm text-muted-foreground">No transactions yet.</div>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {filtered.map((t) => {
              const bank = getBankByName(t.bankName);
              const dt = new Date(t.createdAt);
              const time = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
              return (
                <li key={t.id}>
                  <Link to="/history/$txnId" params={{ txnId: t.id }} className="flex items-center gap-3 py-4">
                    <span className="h-12 w-12 rounded-full bg-success/15 text-success grid place-items-center font-semibold">
                      {t.beneficiaryName.charAt(0).toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate uppercase text-sm">{t.beneficiaryName}</div>
                      <div className="text-xs text-muted-foreground">{time}, Today</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {t.upiId ?? `${t.bankName.toUpperCase()}${t.accountNumber ? "-xx" + t.accountNumber.slice(-4) : ""}`}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`font-semibold ${t.type === "sent" ? "" : "text-success"}`}>
                        {t.type === "sent" ? "-" : "+"}
                        {formatINR(t.amount)}
                      </div>
                      <div className="mt-1 text-[10px] text-muted-foreground inline-flex items-center gap-1">
                        {t.type === "sent" ? "from" : "to"}
                        {bank && (
                          <span className="rounded px-1 py-0.5 text-white text-[8px]" style={{ backgroundColor: bank.color }}>
                            {bank.short.slice(0, 4)}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </MobileShell>
  );
}
