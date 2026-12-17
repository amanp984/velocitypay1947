import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronDown, Delete } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { getDraft, setDraft, usePrimaryAccount, maskAccount, isValidUuid, type PaymentDraft } from "@/lib/upi-store";
import { useBankRecord } from "@/hooks/use-bank-record";
import { BankLogo } from "@/components/upi/BankLogo";
import { useAppSettings } from "@/lib/app-settings";
import { isPaytmGloballyActive } from "@/lib/active-interface";

export const Route = createFileRoute("/pay/amount")({
  head: () => ({ meta: [
    { title: "Enter Payment Amount — FreedomPay" },
    { name: "description", content: "Enter a payment amount and view your sender bank account." },
    { property: "og:title", content: "Enter Payment Amount — FreedomPay" },
    { property: "og:description", content: "Enter a payment amount and view your sender bank account." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AmountScreen,
});

function AmountScreen() {
  const nav = useNavigate();
  const settings = useAppSettings();
  const paytm = isPaytmGloballyActive(settings);
  const primary = usePrimaryAccount();
  const fromBank = useBankRecord(primary.bankId);
  const [draft, setLocal] = useState<PaymentDraft | null>(null);
  const [amt, setAmt] = useState("");

  useEffect(() => {
    const d = getDraft();
    if (!d) {
      nav({ to: "/" });
      return;
    }
    setLocal(d);
  }, [nav]);

  if (!draft) return null;

  const initials = draft.recipientName
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const press = (k: string) => {
    setAmt((prev) => {
      if (k === "back") return prev.slice(0, -1);
      if (k === ".") return prev.includes(".") ? prev : prev + ".";
      const next = prev + k;
      if (next.includes(".") && next.split(".")[1]?.length > 2) return prev;
      if (next.replace(".", "").length > 7) return prev;
      return next;
    });
  };

  const amountNum = parseFloat(amt || "0");
  const accountReady = isValidUuid(primary.id);
  const canPay = amountNum > 0 && accountReady;

  const proceed = () => {
    if (!canPay) return;
    // Always use the freshly hydrated primary account id, never a stale draft.
    setDraft({ ...draft, amount: amountNum, fromAccountId: primary.id });
    nav({ to: "/pay/pin" });
  };

  return (
    <MobileShell>
      <TopBar title="" rightSlot={<button aria-label="More" className="h-10 w-10 grid place-items-center text-xl">⋮</button>} />
      <div className="px-5 pb-6">
        <div className="bg-warning text-foreground/90 -mx-5 mt-1 py-2.5 text-center text-sm font-semibold">
          Making payment {draft.accountNumber ? "" : "for the first time"}
        </div>

        <div className="mt-8 flex flex-col items-center text-center">
          <span className="h-14 w-14 rounded-full bg-warning-surface grid place-items-center font-semibold text-foreground/80">
            {initials || "?"}
          </span>
          <h3 className="mt-3 text-lg font-bold tracking-tight">{draft.recipientName}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {draft.upiId ?? `${draft.bankName} • xx${draft.accountNumber?.slice(-4)}`}
          </p>
          {!draft.upiId && draft.ifsc && <p className="text-xs text-muted-foreground">IFSC: {draft.ifsc}</p>}
          <p className="mt-2 rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground">{"\n"}</p>
        </div>

        <div className="mt-8 text-center">
          <div className="text-4xl font-bold tracking-tight">
            ₹{amt || "0"}
          </div>
          <div className="mx-auto mt-4 max-w-[260px] rounded-2xl bg-card shadow-card border border-border px-4 py-3 text-sm">
            Pay To {draft.recipientName.split(" ").slice(0, 3).join(" ")}
          </div>
        </div>

        <div aria-label="Pay from account" className="mt-6 rounded-2xl border border-border bg-card px-4 py-3 flex min-w-0 items-center gap-3">
          <span className="shrink-0 text-xs text-muted-foreground">Pay from</span>
          <span className="ml-auto inline-flex min-w-0 items-center gap-2 font-semibold">
            <BankLogo bank={fromBank} size="sm" />
            <span className="min-w-0 break-words text-sm">{fromBank?.name.toUpperCase() ?? "BANK"} - {maskAccount(primary.accountNumber).toUpperCase()}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </span>
        </div>

        {paytm && <p className="mt-4 rounded-xl border border-dashed px-3 py-2 text-center text-[10px] font-bold leading-relaxed text-muted-foreground">TEST PAYMENT ONLY · No real bank or UPI transfer will be made.</p>}

        <div className="mt-6 rounded-3xl bg-card shadow-card border border-border overflow-hidden">
          <Keypad onKey={press} />
        </div>

        <button
          disabled={!canPay}
          onClick={proceed}
          className="mt-5 w-full rounded-2xl bg-success text-success-foreground font-semibold py-4 disabled:opacity-40"
          style={paytm ? { backgroundColor: settings.paytmConfig.colors.accent, color: "#ffffff", borderRadius: `${settings.paytmConfig.layout.buttonRadius}px` } : undefined}
        >
          Pay ₹{amt || "0"}
        </button>
      </div>
    </MobileShell>
  );
}

function Keypad({ onKey }: { onKey: (k: string) => void }) {
  const rows: string[][] = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    [".", "0", "back"],
  ];
  return (
    <div className="grid grid-cols-3">
      {rows.flat().map((k) => (
        <button
          key={k}
          onClick={() => onKey(k)}
          className="aspect-[2/1] grid place-items-center text-2xl font-semibold border-b border-r border-border/60 active:bg-muted last:border-r-0"
        >
          {k === "back" ? <Delete className="h-5 w-5 text-muted-foreground" /> : k}
        </button>
      ))}
    </div>
  );
}
