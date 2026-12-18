import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { PaytmProfileScreen } from "@/components/upi/PaytmInterface";
import { isPaytmGloballyActive } from "@/lib/active-interface";
import { useAppSettings } from "@/lib/app-settings";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [
    { title: "Profile — FreedomPay" },
    { name: "description", content: "Review your profile, linked demo accounts, and payment settings." },
    { property: "og:title", content: "Profile — FreedomPay" },
    { property: "og:description", content: "Review your profile, linked demo accounts, and payment settings." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Profile,
});

function Profile() {
  const settings = useAppSettings();
  if (isPaytmGloballyActive(settings)) return <PaytmProfileScreen settings={settings} />;
  return <MobileShell>
    <TopBar title="Profile" />
    <main className="space-y-3 px-5 pb-28 pt-5">
      <p className="rounded-2xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground">Profile tools are available in the active PAYTM-inspired interface.</p>
      <Link to="/manage-accounts" className="flex min-h-12 items-center justify-between rounded-xl border border-border bg-card px-4 text-sm font-semibold">Manage linked accounts<span aria-hidden="true">→</span></Link>
    </main>
  </MobileShell>;
}