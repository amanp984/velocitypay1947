import { createFileRoute } from "@tanstack/react-router";
import { QrCode, Image as ImageIcon, Zap } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";

export const Route = createFileRoute("/scan")({
  head: () => ({ meta: [{ title: "Scan QR — PayFlow" }] }),
  component: Scan,
});

function Scan() {
  return (
    <MobileShell tone="primary">
      <TopBar title="Scan any QR" tone="primary" />
      <div className="px-6 pt-2 text-primary-foreground">
        <p className="text-sm opacity-80">Align QR within the frame to pay instantly.</p>
        <div className="mt-8 aspect-square rounded-3xl bg-primary-foreground/10 border-2 border-primary-foreground/30 grid place-items-center relative overflow-hidden">
          <QrCode className="h-24 w-24 opacity-40" />
          <div className="absolute inset-x-8 top-1/2 h-0.5 bg-primary-foreground/70 animate-pulse" />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <button className="rounded-2xl bg-primary-foreground/10 px-4 py-4 text-left">
            <ImageIcon className="h-5 w-5 mb-2" />
            <div className="font-semibold">Upload QR</div>
            <div className="text-xs opacity-70">From gallery</div>
          </button>
          <button className="rounded-2xl bg-primary-foreground/10 px-4 py-4 text-left">
            <Zap className="h-5 w-5 mb-2" />
            <div className="font-semibold">Flash</div>
            <div className="text-xs opacity-70">Toggle torch</div>
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
