import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Delete, ChevronDown, AlertCircle, Check, Loader2 } from "lucide-react";
import {
  addTransaction,
  clearDraft,
  formatINR,
  getDraft,
  type PaymentDraft,
} from "@/lib/upi-store";


export const Route = createFileRoute("/pay/pin")({
  head: () => ({ meta: [{ title: "Enter UPI PIN — FreedomPay" }] }),
  component: PinScreen,
});

function PinScreen() {
  const nav = useNavigate();
  const [draft, setDraftLocal] = useState<PaymentDraft | null>(null);
  const [pin, setPin] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [phase, setPhase] = useState<"idle" | "loading" | "success">("idle");


  useEffect(() => {
    const d = getDraft();
    if (!d || !d.amount) {
      nav({ to: "/" });
      return;
    }
    setDraftLocal(d);
  }, [nav]);

  const submit = () => {
    if (pin.length !== 4 || submitted || !draft) return;
    setSubmitted(true);
    setPhase("loading");
    let cancelled = false;
    const startedAt = Date.now();
    (async () => {
      try {
        const txn = await addTransaction({
          amount: draft.amount!,
          type: "sent",
          status: "success",
          beneficiaryName: draft.recipientName,
          accountNumber: draft.accountNumber,
          upiId: draft.upiId,
          bankId: draft.bankId,
          bankName: draft.bankName,
          beneficiaryId: draft.beneficiaryId,
          fromBankId: draft.fromBankId,
          fromBankName: draft.fromBankName,
          fromAccountMasked: draft.fromAccountMasked,
        });
        // Smooth: ensure loader is visible at least 1.2s, then show success ~1s
        const elapsed = Date.now() - startedAt;
        const wait = Math.max(0, 1200 - elapsed);
        setTimeout(() => {
          if (cancelled) return;
          setPhase("success");
          setTimeout(() => {
            if (cancelled) return;
            clearDraft();
            nav({ to: "/pay/success/$txnId", params: { txnId: txn.id } });
          }, 1000);
        }, wait);
      } catch (e) {
        console.error(e);
        setPhase("idle");
        setSubmitted(false);
        alert("Payment failed. Please try again.");
      }
    })();
    return () => {
      cancelled = true;
    };
  };



  if (!draft) return null;

  const press = (k: string) => {
    if (k === "ok") {
      submit();
      return;
    }
    setPin((p) => {
      if (k === "back") return p.slice(0, -1);
      if (p.length >= 4) return p;
      return p + k;
    });
  };

  return (
    <div className="min-h-screen w-full bg-muted/40 flex justify-center">
      <div className="relative w-full max-w-md min-h-screen bg-background flex flex-col">
        {/* Bank header */}
        <div className="flex items-start justify-between px-5 pt-6 pb-3">
          <div>
            <div className="text-xs font-semibold tracking-wider text-foreground uppercase">
              {draft.fromBankName ?? "BANK"}
            </div>
            <div className="text-xl font-bold tracking-wide">
              XXXX{draft.fromAccountMasked.replace(/\D/g, "").slice(-4) || "0000"}
            </div>
          </div>
          <div className="text-right">
            <div className="inline-flex items-baseline">
              <span className="text-2xl font-extrabold tracking-tight" style={{ color: "#0a4595" }}>
                UPI
              </span>
              <span className="ml-0.5 text-orange-500 text-2xl leading-none">{"\n"}</span>
            </div>
            <div className="text-[8px] text-muted-foreground tracking-[0.15em]">UNIFIED PAYMENTS INTERFACE</div>
          </div>
        </div>

        {/* To / Sending */}
        <div className="bg-muted/60 px-5 py-3 flex items-start justify-between">
          <div className="text-sm">
            <div className="text-foreground">To:</div>
            <div className="text-foreground mt-1">Sending:</div>
          </div>
          <div className="text-right text-sm">
            <div className="font-semibold truncate max-w-[200px]">{draft.recipientName}</div>
            <div className="font-semibold mt-1 inline-flex items-center gap-1">
              ₹ {draft.amount?.toFixed(2)} <ChevronDown className="h-4 w-4" />
            </div>
          </div>
        </div>

        {/* PIN entry */}
        <div className="px-5 pt-10 text-center">
          <div className="text-sm tracking-wide text-foreground/80">ENTER 4-DIGIT UPI PIN</div>
          <div className="mt-8 flex justify-center gap-6">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-9 w-14 border-b-2 ${pin.length > i ? "border-foreground" : "border-border"} flex items-end justify-center pb-1 text-3xl`}
              >
                {pin[i] ? "•" : ""}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8 mx-5 rounded-2xl bg-warning-surface px-4 py-3 flex items-start gap-2.5">
          <AlertCircle className="h-5 w-5 text-warning mt-0.5 shrink-0" />
          <div className="text-sm leading-snug">
            You are SENDING <b>{formatINR(draft.amount!)}</b> from your account to{" "}
            <b className="uppercase">{draft.recipientName}</b>
          </div>
        </div>

        <div className="flex-1" />

        {/* Keypad */}
        <div className="w-full bg-muted">
          <div className="grid grid-cols-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9", "back", "0", "ok"].map((k) => (
              <button
                key={k}
                onClick={() => press(k)}
                disabled={submitted && k !== "ok"}
                className="aspect-[2/1.1] grid place-items-center text-3xl font-semibold border-t border-r border-background last:border-r-0 active:bg-muted-foreground/10"
                style={{ color: "#0a4595" }}
              >
                {k === "back" ? (
                  <span className="inline-flex items-center justify-center h-8 w-12 rounded-md bg-[#0a4595]/0">
                    <Delete className="h-7 w-7 text-[#0a4595]" />
                  </span>
                ) : k === "ok" ? (
                  <span className="h-12 w-12 rounded-full bg-[#1a4ea5] text-white grid place-items-center">
                    <Check className="h-6 w-6" />
                  </span>
                ) : (
                  k
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Branded loading + success overlay */}
        {phase !== "idle" && (
          <div className="fixed inset-0 z-50 bg-background grid place-items-center">
            <div className="flex flex-col items-center gap-6">
              {phase === "loading" ? (
                <>
                  <div className="relative h-24 w-24">
                    <div className="absolute inset-0 rounded-full border-4 border-muted" />
                    <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-success animate-spin" />
                    <Loader2 className="absolute inset-0 m-auto h-8 w-8 text-success animate-pulse" />
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold tracking-tight">
                      <span className="text-primary">Freedom</span>
                      <span className="text-bank">Pay</span>
                    </div>
                    <div className="mt-1 text-sm text-muted-foreground">Processing your payment…</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="h-24 w-24 rounded-full bg-success grid place-items-center animate-[scale-in_0.4s_ease-out]">
                    <Check className="h-12 w-12 text-success-foreground" strokeWidth={3} />
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-success">Payment Successful</div>
                    <div className="mt-1 text-sm text-muted-foreground">
                      {formatINR(draft.amount!)} sent
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

