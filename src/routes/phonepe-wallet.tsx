import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell } from "@/components/upi/MobileShell";
import { PhonePeWalletScreen } from "@/components/upi/PhonePeTransferScreens";
import { useAppSettings } from "@/lib/app-settings";
import { isPhonePeGloballyActive } from "@/lib/active-interface";

export const Route = createFileRoute("/phonepe-wallet")({
  validateSearch: (search: Record<string, unknown>) => search["from"] === "balance" ? { from: "balance" as const } : {},
  head: () => ({ meta: [
    { title: "Wallet — Simulated Payment Demo" },
    { name: "description", content: "Review the simulated wallet screen. Wallet activation and payments are not connected." },
    { property: "og:title", content: "Wallet — Simulated Payment Demo" },
    { property: "og:description", content: "Review the simulated wallet screen. Wallet activation and payments are not connected." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: WalletRoute,
});

function WalletRoute() {
  const settings = useAppSettings();
  const { from } = Route.useSearch();
  if (isPhonePeGloballyActive(settings)) return <PhonePeWalletScreen backFromBalance={from === "balance"} />;
  return <MobileShell><main className="p-5"><p className="text-sm text-muted-foreground">This wallet screen is only available in the PHONE PE interface.</p><Link to="/" className="mt-3 inline-flex text-sm font-semibold text-primary">Return home</Link></main></MobileShell>;
}