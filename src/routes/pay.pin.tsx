import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Delete, ChevronDown, AlertCircle, Check } from "lucide-react";
import { MobileShell } from "@/components/upi/MobileShell";
import { addTransaction, formatINR, getDraft, SELF_ACCOUNT, type PaymentDraft } from "@/lib/upi-store";
import { getBank } from "@/lib/banks";

export const Route = createFileRoute("/pay/pin")({
  head: () => ({ meta: [{ title: "Enter UPI PIN — PayFlow" }] }),
  component: PinScreen,
});

function PinScreen() {
  const nav = useNavigate();
  const [draft, setDraftLocal] = useState<PaymentDraft | null>(null);
  const [pin, setPin] = useState("");

  useEffect(() => {
    const d = getDraft();
    if (!d || !d.amount) {
      nav({ to: "/" });
      return;
    }
    setDraftLocal(d);
  }, [nav]);

  useEffect(() => {
    if (pin.length === 4 && draft) {
      // simulate authentication
      const t = setTimeout(() => {
        const txn = addTransaction({
          amount: draft.amount!,
          type: "sent",
          status: "success",
          beneficiaryName: draft.recipientName,
          accountNumber: draft.accountNumber,
          upiId: draft.upiId,
          bankId: draft.bankId,
          bankName: draft.bankName,
        });
        nav({ to: "/pay/success/$txnId", params: { txnId: txn.id } });
      }, 600);
      return () => clearTimeout(t);
    }
  }, [pin, draft, nav]);

  if (!draft) return null;
  const fromBank = getBank(draft.fromBankId);

  const press = (k: string) => {
    setPin((p) => {
      if (k === "back") return p.slice(0, -1);
      if (p.length >= 4) return p;
      return p + k;
    });
  };

  return (
    <MobileShell>
      {/* Bank-style header */}
      <div className="flex items-start justify-between px-5 pt-5">
        <div>
          <div className="text-xs font-semibold tracking-wider text-foreground/80 uppercase">
            {fromBank?.name}
          </div>
          <div className="text-lg font-bold">XXXX{SELF_ACCOUNT.masked.slice(-4)}</div>
        </div>
        <div className="text-right">
          <div className="inline-flex items-center gap-1 text-bank font-extrabold tracking-tight text-lg">
            UPI<span className="text-[10px] -mt-2">▶</span>
          </div>
          <div className="text-[9px] text-muted-foreground tracking-wider">UNIFIED PAYMENTS INTERFACE</div>
        </div>
      </div>

      <div className="mx-0 mt-4 bg-muted/60 px-5 py-3 flex items-start justify-between">
        <div className="text-sm">
          <div className="text-muted-foreground">To:</div>
          <div className="text-muted-foreground mt-1">Sending:</div>
        </div>
        <div className="text-right text-sm">
          <div className="font-semibold truncate max-w-[180px]">{draft.recipientName}</div>
          <div className="font-semibold mt-1 inline-flex items-center gap-1">
            {formatINR(draft.amount!)} <ChevronDown className="h-4 w-4" />
          </div>
        </div>
      </div>

      <div className="px-5 pt-8 text-center">
        <div className="text-sm tracking-wide text-foreground/80">ENTER 4-DIGIT UPI PIN</div>
        <div className="mt-6 flex justify-center gap-5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-8 w-12 border-b-2 ${pin.length > i ? "border-foreground" : "border-border"} flex items-end justify-center pb-1 text-2xl`}
            >
              {pin[i] ? "•" : ""}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-10 mx-5 rounded-2xl bg-warning-surface px-4 py-3 flex items-start gap-2.5">
        <AlertCircle className="h-5 w-5 text-warning mt-0.5" />
        <div className="text-sm">
          You are SENDING <b>{formatINR(draft.amount!)}</b> from your account to{" "}
          <b className="uppercase">{draft.recipientName}</b>
        </div>
      </div>

      <div className="mt-auto" />

      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-muted">
        <div className="grid grid-cols-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0", "ok"].map((k) => (
            <button
              key={k}
              onClick={() => k === "ok" ? null : press(k)}
              disabled={k === "ok"}
              className="aspect-[2/1.1] grid place-items-center text-2xl font-semibold border-t border-r border-background last:border-r-0"
            >
              {k === "back" ? (
                <Delete className="h-5 w-5 text-bank" />
              ) : k === "ok" ? (
                <span className="h-10 w-10 rounded-full bg-bank text-bank-foreground grid place-items-center">
                  <Check className="h-5 w-5" />
                </span>
              ) : (
                <span className="text-bank">{k}</span>
              )}
            </button>
          ))}
        </div>
      </div>
      <div className="h-56" />
    </MobileShell>
  );
}
