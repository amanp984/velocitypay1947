import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { QrCode, Image as ImageIcon, Zap, AtSign } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { buildDraftFrom, findBeneficiaryByUpi, setDraft } from "@/lib/upi-store";
import { toast } from "sonner";
import { useAppSettings } from "@/lib/app-settings";

export const Route = createFileRoute("/scan")({
  head: () => ({ meta: [{ title: "Scan QR — FreedomPay" }] }),
  component: Scan,
});

function Scan() {
  const nav = useNavigate();
  const settings = useAppSettings();
  const [upi, setUpi] = useState("");
  const [amt, setAmt] = useState("");

  // Parse a UPI deep-link or plain UPI ID.
  const parse = (raw: string): { upi: string; amount?: number; name?: string } | null => {
    const s = raw.trim();
    if (!s) return null;
    if (s.startsWith("upi://")) {
      try {
        const u = new URL(s);
        const pa = u.searchParams.get("pa") ?? "";
        const am = u.searchParams.get("am");
        const pn = u.searchParams.get("pn") ?? undefined;
        if (!pa) return null;
        return { upi: pa, amount: am ? parseFloat(am) : undefined, name: pn };
      } catch {
        return null;
      }
    }
    return { upi: s };
  };

  const proceed = () => {
    const parsed = parse(upi);
    if (!parsed) {
      toast.error("Invalid UPI ID or QR data");
      return;
    }
    const fixedAmount = parsed.amount ?? (amt ? parseFloat(amt) : undefined);
    const matched = findBeneficiaryByUpi(parsed.upi);
    const recipientName = matched?.name ?? parsed.name ?? parsed.upi.split("@")[0];
    setDraft(
      buildDraftFrom({
        recipientName,
        upiId: parsed.upi,
        bankId: "upi",
        bankName: "UPI",
        amount: fixedAmount,
        isSavedBeneficiary: !!matched,
        beneficiaryId: matched?.id,
      }),
    );
    // If amount is fixed by QR, skip amount entry and go straight to PIN.
    nav({ to: fixedAmount ? "/pay/pin" : "/pay/amount" });
  };

  return (
    <MobileShell tone="primary">
      <TopBar title="Scan any QR" tone="primary" />
      <div className={`px-6 pt-2 text-primary-foreground ${settings.uiPreset === "pure-phone-style" ? "pb-28" : ""}`}>
        <p className="text-sm opacity-80">Align QR within the frame to pay instantly.</p>
        <div className="mt-6 aspect-square rounded-3xl bg-primary-foreground/10 border-2 border-primary-foreground/30 grid place-items-center relative overflow-hidden">
          <QrCode className="h-24 w-24 opacity-40" />
          <div className="absolute inset-x-8 top-1/2 h-0.5 bg-primary-foreground/70 animate-pulse" />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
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

        <div className="mt-6 rounded-2xl bg-primary-foreground/10 p-4">
          <div className="text-xs uppercase tracking-wider opacity-70 font-semibold mb-2">
            Enter UPI ID or paste QR data
          </div>
          <div className="rounded-xl bg-background text-foreground px-3 py-2.5 flex items-center gap-2">
            <AtSign className="h-4 w-4 text-muted-foreground" />
            <input
              value={upi}
              onChange={(e) => setUpi(e.target.value)}
              placeholder="name@okhdfcbank or upi://pay?pa=..."
              className="flex-1 bg-transparent outline-none text-sm"
            />
          </div>
          <div className="mt-3 rounded-xl bg-background text-foreground px-3 py-2.5 flex items-center gap-2">
            <span className="text-muted-foreground text-sm font-semibold">₹</span>
            <input
              value={amt}
              onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ""))}
              placeholder="Optional fixed amount"
              inputMode="decimal"
              className="flex-1 bg-transparent outline-none text-sm"
            />
          </div>
          <button
            onClick={proceed}
            disabled={!upi.trim()}
            className="mt-3 w-full rounded-xl bg-background text-foreground font-semibold py-3 disabled:opacity-40"
          >
            Continue
          </button>
        </div>
      </div>
    </MobileShell>
  );
}
