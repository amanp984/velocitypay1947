import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Compass, Plane, QrCode, ReceiptText } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { useAppSettings } from "@/lib/app-settings";
import { isPaytmGloballyActive } from "@/lib/active-interface";
import { toast } from "sonner";

export const Route = createFileRoute("/explore")({
  head: () => ({ meta: [
    { title: "Explore Services" },
    { name: "description", content: "Explore travel, bill payments and QR tools in this simulated demo." },
    { property: "og:title", content: "Explore Services" },
    { property: "og:description", content: "Explore travel, bill payments and QR tools in this simulated demo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Explore,
});

const destinations = [
  { title: "Travel & tickets", description: "Browse travel options", to: "/travel" as const, icon: Plane },
  { title: "Recharge & bills", description: "Open bill payment options", to: "/recharge" as const, icon: ReceiptText },
  { title: "Scan a QR", description: "Open the demo QR scanner", to: "/scan" as const, icon: QrCode },
];

function Explore() {
  const settings = useAppSettings();
  return (
    <MobileShell>
      <TopBar title="Explore" />
      <main className="naaavii-page space-y-4 px-5 pb-28 pt-2">
        <div className="flex items-center gap-3 border-b border-border pb-4">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Compass className="h-5 w-5" /></span>
          <div><h1 className="font-bold">Explore {settings.appName}</h1><p className="text-sm text-muted-foreground">Explore services available in this demo.</p></div>
        </div>
        {destinations.map(({ title, description, to, icon: Icon }) => (
          <Link key={title} to={to} className="naaavii-transition flex items-center gap-3 rounded-[var(--radius-card)] border border-border bg-card p-4 shadow-card hover:border-primary/40">
            <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 flex-1"><span className="block font-semibold">{title}</span><span className="mt-0.5 block text-sm text-muted-foreground">{description}</span></span>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        ))}
        {isPaytmGloballyActive(settings) && <section className="border-t border-border pt-4"><h2 className="text-sm font-bold">Financial services · demo</h2><p className="mt-1 text-xs text-muted-foreground">These services are not connected to a provider in this test build.</p><div className="mt-3 grid grid-cols-2 gap-2">{["Gold & silver", "Personal loan", "Mutual funds", "Free tools"].map((label) => <button key={label} type="button" onClick={() => toast.info(`${label} is not connected in this demo.`)} className="min-h-12 rounded-xl border border-border bg-card px-3 text-left text-xs font-semibold">{label}<span className="mt-1 block text-[10px] font-normal text-muted-foreground">Not connected</span></button>)}</div></section>}
      </main>
    </MobileShell>
  );
}