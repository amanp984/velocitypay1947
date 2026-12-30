import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { MobileShell } from "@/components/upi/MobileShell";
import { PhonePeAccountBalanceDetail } from "@/components/upi/PhonePeTransferScreens";
import { useAppSettings } from "@/lib/app-settings";
import { isPhonePeGloballyActive } from "@/lib/active-interface";
import { useAccounts, useOwnerDataLoadState } from "@/lib/upi-store";

export const Route = createFileRoute("/account-balance/$accountId")({
  validateSearch: (search: Record<string, unknown>) => search["from"] === "phonepe-wallet" ? { from: "phonepe-wallet" as const } : {},
  head: () => ({ meta: [
    { title: "Bank Balance — Payment Demo" },
    { name: "description", content: "View a saved test balance for a linked bank account. Live balance checks are not connected." },
    { property: "og:title", content: "Bank Balance — Payment Demo" },
    { property: "og:description", content: "View a saved test balance for a linked bank account. Live balance checks are not connected." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AccountBalanceRoute,
});

function AccountBalanceRoute() {
  const { accountId } = useParams({ from: "/account-balance/$accountId" });
  const { from } = Route.useSearch();
  const settings = useAppSettings();
  const accounts = useAccounts();
  const loadState = useOwnerDataLoadState();
  const account = accounts.find((item) => item.id === accountId);

  if (!isPhonePeGloballyActive(settings)) return <MobileShell><main className="p-5"><p className="text-sm text-muted-foreground">This balance detail is only available in the PHONE PE interface.</p><Link to="/" className="mt-3 inline-flex text-sm font-semibold text-primary">Return home</Link></main></MobileShell>;
  if (loadState.status === "loading") return <MobileShell><p role="status" className="flex items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Loading linked account…</p></MobileShell>;
  if (loadState.status === "error") return <MobileShell><p role="alert" className="p-6 text-center text-sm text-muted-foreground">{loadState.message}</p></MobileShell>;
  if (!account || account.isActive === false) return <MobileShell><main className="p-5"><p className="text-sm text-muted-foreground">This linked account is no longer available.</p><Link to="/balance" search={from === "phonepe-wallet" ? { from: "phonepe-wallet" } : {}} className="mt-3 inline-flex text-sm font-semibold text-primary">Back to accounts</Link></main></MobileShell>;
  return <PhonePeAccountBalanceDetail account={account} backFromWallet={from === "phonepe-wallet"} />;
}