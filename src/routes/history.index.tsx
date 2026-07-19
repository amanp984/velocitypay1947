import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { formatINR, useTransactions } from "@/lib/upi-store";
import { getBankByName } from "@/lib/banks";

export const Route = createFileRoute("/history/")({
  head: () => ({ meta: [{ title: "Transactions — FreedomPay" }] }),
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
      <TopBar title="Transactions" />
      <div className="px-5 pb-10">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search contact"
            className="w-full rounded-2xl border border-border bg-background pl-10 pr-3 py-3 text-sm outline-none focus:border-bank"
          />
        </div>

        <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button className="h-8 w-8 grid place-items-center rounded-full border border-border shrink-0">
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
          <span className="h-5 w-px bg-border mx-1" />
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setActive(active === f ? null : f)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${
                active === f ? "bg-foreground text-background border-foreground" : "border-border bg-background"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <h3 className="mt-5 mb-1 text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
          Recent
        </h3>

        {filtered.length === 0 ? (
          <div className="mt-8 text-center text-sm text-muted-foreground">No transactions yet.</div>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
            {filtered.map((t) => {
              const bank = getBankByName(t.bankName);
              const dt = new Date(t.createdAt);
              const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
              const date = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
              const statusColor =
                t.status === "success" ? "text-success" : t.status === "failed" ? "text-destructive" : "text-muted-foreground";
              return (
                <li key={t.id}>
                  <Link to="/history/$txnId" params={{ txnId: t.id }} className="flex items-center gap-3 px-4 py-3 active:bg-muted/40">
                    <BankLogo bank={bank} size="md" />
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="font-semibold truncate text-sm leading-tight">{t.beneficiaryName}</div>
                      {t.upiId && (
                        <div className="text-[11px] text-muted-foreground truncate mt-0.5">{t.upiId}</div>
                      )}
                      <div className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {date} · {time}
                      </div>
                      <div className={`text-[11px] mt-0.5 capitalize ${statusColor}`}>
                        {t.status}
                      </div>
                    </div>

                    <div className={`text-sm font-semibold shrink-0 tabular-nums text-right ${t.type === "sent" ? "text-foreground" : "text-success"}`}>
                      {t.type === "sent" ? "−" : "+"}
                      {formatINR(t.amount)}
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