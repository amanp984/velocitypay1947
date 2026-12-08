import { createFileRoute } from "@tanstack/react-router";
import { Plane, Train, Bus, Hotel } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { useAppSettings } from "@/lib/app-settings";

export const Route = createFileRoute("/travel")({
  head: () => ({ meta: [
    { title: "Travel & Tickets — PayFlow" },
    { name: "description", content: "Browse the travel and ticket categories shown in the PayFlow demo." },
    { property: "og:title", content: "Travel & Tickets — PayFlow" },
    { property: "og:description", content: "Browse the travel and ticket categories shown in the PayFlow demo." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Travel,
});

const items = [
  { label: "Flight", icon: Plane },
  { label: "Train", icon: Train },
  { label: "Bus", icon: Bus },
  { label: "Hotels", icon: Hotel },
];

function Travel() {
  const settings = useAppSettings();
  return (
    <MobileShell>
      <TopBar title="Travel & Tickets" />
      <div className="px-5 pb-10">
        <div className="grid grid-cols-4 gap-3">
          {items.map(({ label, icon: Icon }) => (
            <button key={label} className="flex flex-col items-center gap-2">
              <span className="h-12 w-12 grid place-items-center text-bank">
                <Icon className="h-6 w-6" />
              </span>
              <span className="text-xs">{label}</span>
            </button>
          ))}
        </div>
        <div className="mt-6 rounded-2xl border border-border bg-card p-4 text-sm">
          Get up to <b>₹150 OFF</b> on your first booking with {settings.appName} Travel.
        </div>
      </div>
    </MobileShell>
  );
}
