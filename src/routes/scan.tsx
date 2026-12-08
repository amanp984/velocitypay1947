import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { QrCode, Image as ImageIcon, Zap, AtSign } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { buildDraftFrom, findBeneficiaryByUpi, setDraft } from "@/lib/upi-store";
import { toast } from "sonner";
import { useAppSettings } from "@/lib/app-settings";
import { parseUpiQrData, resolveRecipientName } from "@/lib/upi-recipient";

export const Route = createFileRoute("/scan")({
  head: () => ({ meta: [
    { title: "Scan QR — FreedomPay" },
    { name: "description", content: "Scan or enter UPI QR payment data to prepare a clearly simulated transfer." },
    { property: "og:title", content: "Scan QR — FreedomPay" },
    { property: "og:description", content: "Scan or enter UPI QR payment data to prepare a clearly simulated transfer." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Scan,
});

function Scan() {
  const nav = useNavigate();
  const settings = useAppSettings();
  const [upi, setUpi] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [amt, setAmt] = useState("");
  const parsedInput = parseUpiQrData(upi);

  const proceed = () => {
    const parsed = parsedInput;
    if (!parsed) {
      toast.error("Invalid UPI ID or QR data");
      return;
    }
    const enteredAmount = amt ? Number(amt) : Number.NaN;
    const fixedAmount = parsed.amount ?? (Number.isFinite(enteredAmount) && enteredAmount > 0 ? enteredAmount : undefined);
    const matched = findBeneficiaryByUpi(parsed.upiId);
    setDraft(
      buildDraftFrom({
        recipientName: resolveRecipientName(recipientName, matched?.name, parsed.recipientName),
        upiId: parsed.upiId,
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
            UPI ID / QR Data
          </div>
          <div className="rounded-xl bg-background text-foreground px-3 py-2.5 flex items-center gap-2">
            <AtSign className="h-4 w-4 text-muted-foreground" />
            <input
              aria-label="UPI ID or QR Data"
              value={upi}
              onChange={(e) => {
                const value = e.target.value;
                setUpi(value);
                const parsed = parseUpiQrData(value);
                if (!recipientName.trim() && parsed?.recipientName) setRecipientName(parsed.recipientName);
              }}
              placeholder="name@okhdfcbank or upi://pay?pa=..."
              className="flex-1 bg-transparent outline-none text-sm"
            />
          </div>
          <div className="mt-3">
            <div className="mb-2 px-1 text-xs uppercase tracking-wider opacity-70 font-semibold">Recipient Name</div>
            <div className="rounded-xl bg-background text-foreground px-3 py-2.5 flex items-center gap-2">
              <input
                aria-label="Recipient Name"
                autoComplete="name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Enter recipient full name"
                className="flex-1 bg-transparent outline-none text-sm"
              />
            </div>
          </div>
          <div className="mt-3 rounded-xl bg-background text-foreground px-3 py-2.5 flex items-center gap-2">
            <span className="text-muted-foreground text-sm font-semibold">₹</span>
            <input
              aria-label="Optional Fixed Amount"
              value={parsedInput?.amount !== undefined ? String(parsedInput.amount) : amt}
              readOnly={parsedInput?.amount !== undefined}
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
