import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Lock } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { useAppSettings } from "@/lib/app-settings";
import { formatINR, maskAccount, useAccounts } from "@/lib/upi-store";
import { isAccountFieldVisible } from "@/lib/account-config";

export const Route = createFileRoute("/manage-accounts/$accountId")({
  head: () => ({ meta: [
    { title: "Account Details — FreedomPay" },
    { name: "description", content: "Review information for a linked bank account." },
    { property: "og:title", content: "Account Details — FreedomPay" },
    { property: "og:description", content: "Review information for a linked bank account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AccountDetails,
});

function AccountDetails() {
  const { accountId } = Route.useParams();
  const account = useAccounts().find((item) => item.id === accountId && item.isActive !== false);
  const visibility = useAppSettings().accountVisibility;
  const bank = useBankRecord(account?.bankId);
  if (!account) return <MobileShell><TopBar title="Account Details" /><div className="px-5 py-10 text-center text-sm text-muted-foreground">This account is unavailable.</div><div className="px-5"><Link to="/manage-accounts" className="text-sm font-semibold text-bank">Back to My Accounts</Link></div></MobileShell>;

  const row = (key: keyof typeof visibility, label: string, value: string | undefined) => isAccountFieldVisible(visibility, key) && value ? <div key={key} className="flex min-w-0 items-start justify-between gap-4 border-b border-border py-3 last:border-0"><span className="shrink-0 text-sm text-muted-foreground">{label}</span><span className="min-w-0 break-words text-right text-sm font-medium">{value}</span></div> : null;
  return <MobileShell>
    <TopBar title="Account Details" />
    <div className="space-y-4 px-5 pb-10 pt-4">
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card">
        <div className="flex items-center gap-4">{visibility.bankName && <BankLogo bank={bank} size="lg" />}<div className="min-w-0">{visibility.bankName && <h1 className="break-words text-lg font-bold">{bank?.name ?? account.bankName}</h1>}{visibility.accountNumber && <p className="mt-1 text-sm text-muted-foreground">{maskAccount(account.accountNumber)}</p>}</div></div>
        {visibility.balance && <div className="mt-5 border-t border-border pt-4"><p className="text-xs text-muted-foreground">Available balance</p><p className="mt-1 text-2xl font-bold tabular-nums">{formatINR(account.balance)}</p></div>}
      </section>
      <section className="rounded-2xl border border-border bg-card px-4 py-1 shadow-card">
        {row("holderName", "Account holder", account.holderName)}
        {row("bankName", "Bank", bank?.name ?? account.bankName)}
        {row("accountNumber", "Account number", `•••• •••• ${account.accountNumber.slice(-4)}`)}
        {row("ifsc", "IFSC code", account.ifsc || "Not provided")}
        {row("branchName", "Branch", account.branchName || "Not provided")}
        {row("accountType", "Account type", account.accountType ?? "Savings")}
        {row("accountStatus", "Account status", account.isActive === false ? "Inactive" : "Active")}
        {row("primaryStatus", "Primary account", account.isPrimary ? "Primary" : "Secondary")}
      </section>
      <div className="flex items-start gap-3 rounded-2xl border border-dashed border-border bg-muted/40 p-4 text-xs leading-relaxed text-muted-foreground"><Lock className="mt-0.5 h-4 w-4 shrink-0" /><span>Account information is managed by the administrator and is read-only here.</span></div>
      <Link to="/manage-accounts" className="inline-flex items-center gap-2 text-sm font-semibold text-bank"><ArrowLeft className="h-4 w-4" />Back to My Accounts</Link>
      {visibility.primaryStatus && account.isPrimary && <div className="inline-flex items-center gap-2 rounded-full bg-success-surface px-3 py-1.5 text-xs font-semibold text-success"><Check className="h-3.5 w-3.5" />Primary account</div>}
    </div>
  </MobileShell>;
}