import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff, ArrowRight, Wallet } from "lucide-react";
import { useState } from "react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { formatINR, maskAccount, usePrimaryAccount, useTransactions } from "@/lib/upi-store";

export const Route = createFileRoute("/balance")({
  head: () => ({ meta: [{ title: "Balance & History — FreedomPay" }] }),
  component: Balance,
});

function Balance() {
  const [show, setShow] = useState(false);
  const primary = usePrimaryAccount();
  const txns = useTransactions().slice(0, 5);
  return (
    <MobileShell>
      <TopBar title="Balance & History" />
      <div className="px-5 pb-10">
        <div className="rounded-3xl bg-gradient-to-br from-bank to-primary text-primary-foreground p-5 shadow-card">
          <div className="text-xs opacity-80">Available Balance</div>
          <div className="mt-2 flex items-center gap-3">
            <div className="text-3xl font-bold">
              {show ? formatINR(primary.balance) : "₹ ••••••"}
            </div>
            <button onClick={() => setShow((s) => !s)} className="opacity-80">
              {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>
          <div className="mt-4 text-sm opacity-90">{primary.bankName === "Federal Bank" ? "\n" : primary.bankName} • {maskAccount(primary.accountNumber)}</div>
        </div>

        <Link
          to="/manage-accounts"
          className="mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 active:scale-[0.99]"
        >
          <Wallet className="h-5 w-5 text-bank" />
          <span className="flex-1 font-semibold text-sm">Manage Accounts</span>
          <ArrowRight className="h-4 w-4 text-muted-foreground" />
        </Link>

        <div className="mt-6 flex items-center justify-between">
          <h3 className="font-semibold">Recent Transactions</h3>
          <Link to="/history" className="text-sm font-semibold text-bank inline-flex items-center gap-1">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {txns.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No transactions yet.
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border bg-card overflow-hidden">
            {txns.map((t) => {
              const dt = new Date(t.createdAt);
              const date = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
              const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
              return (
                <li key={t.id}>
                  <Link to="/history/$txnId" params={{ txnId: t.id }} className="flex items-center gap-3 px-4 py-3 active:bg-muted/40">
                    <span className="h-10 w-10 rounded-full bg-success/15 text-success grid place-items-center font-semibold shrink-0">
                      {t.beneficiaryName.charAt(0).toUpperCase()}
                    </span>
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="font-medium truncate text-sm leading-tight">{t.beneficiaryName}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{date} · {time}</div>
                    </div>
                    <div className="text-sm font-semibold shrink-0 tabular-nums text-right">
                      {t.type === "sent" ? "-" : "+"}{formatINR(t.amount)}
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
