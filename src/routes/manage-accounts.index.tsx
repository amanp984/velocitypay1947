import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Lock, Star, ChevronRight } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { useAppSettings } from "@/lib/app-settings";
import { formatINR, maskAccount, setPrimaryAccount, useAccounts } from "@/lib/upi-store";
import { isAccountFieldVisible } from "@/lib/account-config";

export const Route = createFileRoute("/manage-accounts/")({
  head: () => ({ meta: [
    { title: "My Accounts — FreedomPay" },
    { name: "description", content: "View linked bank accounts and choose the primary payment account." },
    { property: "og:title", content: "My Accounts — FreedomPay" },
    { property: "og:description", content: "View linked bank accounts and choose the primary payment account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ManageAccounts,
});

function AccountCard({ account, visibility }: { account: ReturnType<typeof useAccounts>[number]; visibility: ReturnType<typeof useAppSettings>["accountVisibility"] }) {
  const bank = useBankRecord(account.bankId);
  return <li className={`overflow-hidden rounded-[1.65rem] border bg-card p-4 shadow-card ${account.isPrimary ? "border-success" : "border-border"}`}>
    <Link to="/manage-accounts/$accountId" params={{ accountId: account.id }} className="flex min-w-0 items-center gap-3">
      {visibility.bankName && <BankLogo bank={bank} size="lg" />}
      <div className="min-w-0 flex-1">
        {visibility.bankName && <div className="truncate text-base font-semibold">{bank?.name ?? account.bankName}</div>}
        {visibility.accountNumber && <div className="mt-1 text-sm text-muted-foreground">{maskAccount(account.accountNumber)}</div>}
        {visibility.holderName && <div className="mt-1 truncate text-xs text-muted-foreground">{account.holderName}</div>}
        {visibility.accountType && <div className="mt-1 text-xs text-muted-foreground">{account.accountType ?? "Savings"}</div>}
      </div>
      <div className="flex max-w-[45%] flex-col items-end gap-1 text-right">
        {visibility.balance && <span className="break-words text-sm font-semibold tabular-nums">{formatINR(account.balance)}</span>}
        {visibility.primaryStatus && account.isPrimary && <span className="inline-flex items-center gap-1 rounded-full bg-success-surface px-2 py-1 text-[10px] font-semibold text-success"><Check className="h-3 w-3" />Primary</span>}
        <ChevronRight className="mt-1 h-4 w-4 text-muted-foreground" />
      </div>
    </Link>
    {!account.isPrimary && account.isActive !== false && <button onClick={() => void setPrimaryAccount(account.id)} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-success px-3 py-2 text-sm font-semibold text-success-foreground"><Star className="h-4 w-4" />Set as Primary</button>}
  </li>;
}

function ManageAccounts() {
  const accounts = useAccounts().filter((account) => account.isActive !== false);
  const visibility = useAppSettings().accountVisibility;
  return <MobileShell>
    <TopBar title="My Accounts" />
    <div className="px-5 pb-10 pt-5">
      <p className="mb-5 text-sm text-muted-foreground">Select your primary account. It will be used as the sender for payments.</p>
      {accounts.length ? <ul className="space-y-4">{accounts.map((account) => <AccountCard key={account.id} account={account} visibility={visibility} />)}</ul> : <div className="rounded-2xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">No active accounts are available.</div>}
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-dashed border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 h-4 w-4 shrink-0" />
        <span>Account details and balances are managed by the administrator. Contact the administrator to request a change.</span>
      </div>
      <Link to="/" className="mt-6 inline-flex text-sm font-semibold text-bank">← Back to home</Link>
    </div>
  </MobileShell>;
}