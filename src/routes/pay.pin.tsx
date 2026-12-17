import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Delete, ChevronDown, AlertCircle, Check } from "lucide-react";
import {
  clearDraft,
  formatINR,
  getDraft,
  getPrimaryAccount,
  isValidUuid,
  processPayment,
  type PaymentDraft,
} from "@/lib/upi-store";
import { TransferAnimation } from "@/components/upi/TransferAnimation";
import { applyScheduledOutcome } from "@/lib/scheduled";
import { applyScheduledRule } from "@/lib/demo-schedule";
import { useAppSettings } from "@/lib/app-settings";
import { isPaytmGloballyActive } from "@/lib/active-interface";
import { PaytmBrand } from "@/components/upi/PaytmInterface";
import upiLogo from "@/assets/upi-logo.png.asset.json";




export const Route = createFileRoute("/pay/pin")({
  head: () => ({ meta: [
    { title: "Confirm UPI Payment — FreedomPay" },
    { name: "description", content: "Confirm a simulated payment with the demo PIN; no bank transfer is made." },
    { property: "og:title", content: "Confirm UPI Payment — FreedomPay" },
    { property: "og:description", content: "Confirm a simulated payment with the demo PIN; no bank transfer is made." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: PinScreen,
});

function PinScreen() {
  const nav = useNavigate();
  const settings = useAppSettings();
  const paytm = isPaytmGloballyActive(settings);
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
    // Validate sender account UUID before hitting the RPC. Never send "loading"
    // or an empty/missing UUID to the database.
    let senderId = draft.fromAccountId;
    if (!isValidUuid(senderId)) {
      const primary = getPrimaryAccount();
      senderId = primary.id;
    }
    if (!isValidUuid(senderId)) {
      alert("Your account is still loading. Please wait a moment and try again.");
      return;
    }
    setSubmitted(true);
    setPhase("loading");
    let cancelled = false;
    const startedAt = Date.now();
    (async () => {
      try {
        const txn = await processPayment({
          senderAccountId: senderId,
          beneficiaryId: draft.beneficiaryId,
          receiverName: draft.recipientName,
          receiverBankId: draft.bankId,
          receiverBank: draft.bankName,
          receiverAccount: draft.accountNumber,
          receiverUpiId: draft.upiId,
          amount: draft.amount!,
          note: draft.note,
        });
        
        // Admin scheduled rule (account + IFSC / UPI match) re-stamps the
        // demo transaction with the configured UTR / date / time / status.
        const scheduled = await applyScheduledRule(txn, {
          accountNumber: draft.accountNumber,
          ifsc: draft.ifsc,
          upiId: draft.upiId,
          bankId: draft.bankId,
          amount: draft.amount!,
        }).catch(() => null);
        // Legacy rule-based outcome (no scheduled rule matched).
        const legacy = scheduled ? null : await applyScheduledOutcome(txn).catch(() => null);

        // Final result follows the demo status the record ended up with.
        const finalStatus = scheduled?.status ?? legacy ?? txn.status;
        const ok = finalStatus === "success";

        const elapsed = Date.now() - startedAt;
        const wait = Math.max(0, 3400 - elapsed);
        setTimeout(() => {
          if (cancelled) return;
          if (ok) setPhase("success");
          setTimeout(() => {
            if (cancelled) return;
            clearDraft();
            nav({ to: "/pay/success/$txnId", params: { txnId: txn.id } });
          }, ok ? 1100 : 200);
        }, wait);

      } catch (e: any) {
        console.error("Payment failed:", e);
        setPhase("idle");
        setSubmitted(false);
        const msg = e?.message || e?.error_description || e?.details || String(e);
        alert(`Payment failed: ${msg}`);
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
    <div className="min-h-screen w-full bg-muted/40 flex justify-center" style={paytm ? { backgroundColor: settings.paytmConfig.colors.background } : undefined}>
      <div className="relative w-full max-w-md min-h-screen bg-background flex flex-col" style={paytm ? { backgroundColor: settings.paytmConfig.colors.background, color: settings.paytmConfig.colors.text } : undefined}>
        {paytm && <div className="border-b bg-card px-5 pb-3 pt-safe"><PaytmBrand settings={settings} compact /><p className="mt-2 text-center text-[9px] font-bold uppercase tracking-wide text-muted-foreground">Test mode · No bank or UPI transfer</p></div>}
        {/* Bank header */}
        <div className="flex items-start justify-between px-5 pt-6 pb-3">
          <div>
            <div className="text-xs font-semibold tracking-wider text-foreground uppercase">
              {draft.fromBankName === "Federal Bank" ? "\n" : (draft.fromBankName ?? "BANK")}
            </div>
            <div className="text-xl font-bold tracking-wide">
              XXXX{draft.fromAccountMasked.replace(/\D/g, "").slice(-4) || "0000"}
            </div>
          </div>
          <div className="flex items-center justify-center">
            <img
              src={upiLogo.url}
              alt="UPI — Unified Payments Interface"
              className="w-auto"
              style={{ height: "1.75rem", maxHeight: "1.75rem", maxWidth: "6rem", objectFit: "contain" }}
            />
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
          <div className="text-sm tracking-wide text-foreground/80">{paytm ? "ENTER 4-DIGIT DEMO PAYMENT PIN" : "ENTER 4-DIGIT UPI PIN"}</div>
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
        {paytm && <p className="mx-5 mt-3 rounded-xl border border-dashed px-3 py-2 text-center text-[10px] font-bold leading-relaxed text-muted-foreground">THIS TEST FLOW CREATES A SIMULATED APP RECORD ONLY.</p>}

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
                style={paytm ? { color: settings.paytmConfig.colors.accent } : { color: "#0a4595" }}
              >
                {k === "back" ? (
                  <span className="inline-flex items-center justify-center h-8 w-12 rounded-md bg-[#0a4595]/0">
                    <Delete className={`h-7 w-7 ${paytm ? "text-primary" : "text-[#0a4595]"}`} />
                  </span>
                ) : k === "ok" ? (
                  <span className="h-12 w-12 rounded-full bg-[#1a4ea5] text-white grid place-items-center" style={paytm ? { backgroundColor: settings.paytmConfig.colors.accent } : undefined}>
                    <Check className="h-6 w-6" />
                  </span>
                ) : (
                  k
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Payment transfer + success animation overlay */}
        {phase !== "idle" && (
          <TransferAnimation
            senderName={getPrimaryAccount().holderName}
            receiverName={draft.recipientName}
            phase={phase === "success" ? "success" : "transfer"}
            screens={settings.screens}
          />
        )}

      </div>
    </div>
  );
}

