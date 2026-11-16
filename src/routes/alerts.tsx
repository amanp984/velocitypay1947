import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Clock3 } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { formatINR, useTransactions } from "@/lib/upi-store";
import { getBankByName } from "@/lib/banks";
import { statusUi } from "@/lib/txn-status";

export const Route = createFileRoute("/alerts")({
  head: () => ({
    meta: [
      { title: "Alerts — PayFlow" },
      { name: "description", content: "Review updates from saved simulated transactions in PayFlow." },
      { property: "og:title", content: "Alerts — PayFlow" },
      { property: "og:description", content: "Review updates from saved simulated transactions in PayFlow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Alerts,
});

function Alerts() {
  const updates = useTransactions()
    .filter((txn) => txn.status !== "success")
    .sort((left, right) => right.createdAt - left.createdAt);

  return (
    <MobileShell>
      <TopBar title="Alerts" />
      <main className="pure-phone-page px-5 pb-28">
        <p className="mb-4 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">Updates shown here come from saved demo transaction records.</p>
        {updates.length === 0 ? (
          <div className="py-16 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-success" aria-hidden="true" />
            <h1 className="mt-3 text-base font-semibold">You’re all caught up</h1>
            <p className="mt-1 text-sm text-muted-foreground">No pending, processing, or failed demo transactions.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border rounded-md border border-border bg-card">
            {updates.map((txn) => {
              const meta = statusUi(txn.status);
              const Icon = txn.status === "failed" ? AlertCircle : Clock3;
              const date = new Date(txn.createdAt);
              return (
                <li key={txn.id}>
                  <Link to="/history/$txnId" params={{ txnId: txn.id }} className="flex items-center gap-3 px-3 py-4">
                    <BankLogo bank={getBankByName(txn.bankName)} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{meta.title}</span>
                      <span className="mt-1 block truncate text-xs text-muted-foreground">{txn.beneficiaryName} · {date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                      <span className="mt-1 block text-[11px] text-muted-foreground">Simulated transaction status · DEMO</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <Icon className={`ml-auto h-4 w-4 ${txn.status === "failed" ? "text-destructive" : "text-warning"}`} aria-hidden="true" />
                      <span className="mt-1 block text-xs font-semibold tabular-nums">{formatINR(txn.amount)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </MobileShell>
  );
}