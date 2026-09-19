import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Lock, Star } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { getBank } from "@/lib/banks";
import { formatINR, maskAccount, setPrimaryAccount, useAccounts } from "@/lib/upi-store";

export const Route = createFileRoute("/manage-accounts/")({
  head: () => ({
    meta: [
      { title: "My Accounts — FreedomPay" },
      { name: "description", content: "View your linked bank accounts and choose which one to pay from." },
      { property: "og:title", content: "My Accounts — FreedomPay" },
      { property: "og:description", content: "View your linked bank accounts and choose which one to pay from." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ManageAccounts,
});

function ManageAccounts() {
  const accounts = useAccounts();

  return (
    <MobileShell>
      <TopBar title="My Accounts" />
      <div className="px-5 pb-10">
        <p className="mb-3 text-xs text-muted-foreground">
          Select your primary account. It will be used as the sender for all payments.
        </p>

        <ul className="space-y-3">
          {accounts.map((a) => {
            const bank = getBank(a.bankId);
            return (
              <li
                key={a.id}
                className={`rounded-2xl border bg-card p-4 ${a.isPrimary ? "border-success" : "border-border"}`}
              >
                <div className="flex items-center gap-3">
                  {bank && <BankLogo bank={bank} size="md" />}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{a.bankName}</div>
                    <div className="text-xs text-muted-foreground">
                      {maskAccount(a.accountNumber)} • {a.holderName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold tabular-nums">{formatINR(a.balance)}</div>
                    {a.isPrimary && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-success-surface px-2 py-0.5 text-[10px] font-semibold text-success">
                        <Check className="h-3 w-3" /> Primary
                      </span>
                    )}
                  </div>
                </div>
                {!a.isPrimary && (
                  <div className="mt-3">
                    <button
                      onClick={() => setPrimaryAccount(a.id)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-success py-2 text-sm font-semibold text-success-foreground"
                    >
                      <Star className="h-4 w-4" /> Set as Primary
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex items-start gap-2 rounded-2xl border border-dashed border-border bg-muted/40 p-3 text-[11px] text-muted-foreground">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Account details and balances are managed by the administrator and cannot be edited here.
          </span>
        </div>

        <Link to="/" className="mt-6 inline-flex text-sm font-semibold text-bank">
          ← Back to home
        </Link>
      </div>
    </MobileShell>
  );
}
