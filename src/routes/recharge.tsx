import { createFileRoute } from "@tanstack/react-router";
import { CreditCard, Smartphone, Lightbulb, Calendar, Wifi, Tv, Droplets, Flame } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { useAppSettings } from "@/lib/app-settings";
import { isPaytmGloballyActive } from "@/lib/active-interface";
import { toast } from "sonner";

export const Route = createFileRoute("/recharge")({
  head: () => ({ meta: [
    { title: "Recharge & Bills — PayFlow" },
    { name: "description", content: "Browse mobile, utility and subscription bill categories available in the PayFlow demo." },
    { property: "og:title", content: "Recharge & Bills — PayFlow" },
    { property: "og:description", content: "Browse mobile, utility and subscription bill categories available in the PayFlow demo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Recharge,
});

const items = [
  { label: "Mobile Recharge", icon: Smartphone },
  { label: "Credit Card Bill", icon: CreditCard },
  { label: "Electricity Bill", icon: Lightbulb },
  { label: "Loan EMI", icon: Calendar },
  { label: "Broadband", icon: Wifi },
  { label: "DTH", icon: Tv },
  { label: "Water Bill", icon: Droplets },
  { label: "Gas Bill", icon: Flame },
];

function Recharge() {
  const settings = useAppSettings();
  const paytm = isPaytmGloballyActive(settings);
  return (
    <MobileShell>
      <TopBar title="Recharge & Bills" />
      <div className="px-5 pb-10">
        <div className="grid grid-cols-3 gap-3">
          {items.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => { if (paytm) toast.info(`${label} is a demo category; no bill-payment provider is connected.`); }}
              className="rounded-2xl border border-border bg-card p-4 flex flex-col items-center gap-2 active:scale-[0.99]"
            >
              <span className="h-11 w-11 rounded-xl bg-bank-surface text-bank grid place-items-center">
                <Icon className="h-5 w-5" />
              </span>
              <span className="text-xs font-medium text-center leading-tight">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </MobileShell>
  );
}
