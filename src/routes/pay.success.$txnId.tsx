import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { Check, Share2 } from "lucide-react";
import {
  findBeneficiaryByAccount,
  findBeneficiaryByUpi,
  formatINR,
  getTransaction,
  saveBeneficiary,
} from "@/lib/upi-store";
import { shareReceipt } from "@/lib/receipt-image";
import { useAppSettings } from "@/lib/app-settings";
import upiPoweredStrip from "@/assets/upi-powered-strip.png.asset.json";
import { useEffect, useState } from "react";
import { toast } from "sonner";


export const Route = createFileRoute("/pay/success/$txnId")({
  head: () => ({ meta: [{ title: "Payment Successful — FreedomPay" }] }),
  component: Success,
});

function Success() {
  const { txnId } = useParams({ from: "/pay/success/$txnId" });
  const nav = useNavigate();
  const txn = typeof window !== "undefined" ? getTransaction(txnId) : undefined;
  const settings = useAppSettings();
  const [showSave, setShowSave] = useState(false);

  useEffect(() => {
    if (!txn) return;
    if (txn.upiId && !findBeneficiaryByUpi(txn.upiId)) {
      setShowSave(true);
    } else if (txn.accountNumber && !findBeneficiaryByAccount(txn.accountNumber)) {
      setShowSave(true);
    }
  }, [txn]);


  if (!txn) {
    return (
      <div className="min-h-[100dvh] grid place-items-center text-sm">Loading…</div>
    );
  }

  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });

  const saveAsBenf = async () => {
    try {
      if (txn.upiId) {
        await saveBeneficiary({
          name: txn.beneficiaryName,
          bankId: "upi",
          bankName: "UPI",
          accountNumber: txn.upiId,
        });
      } else if (txn.accountNumber) {
        await saveBeneficiary({
          name: txn.beneficiaryName,
          bankId: txn.bankId,
          bankName: txn.bankName,
          accountNumber: txn.accountNumber,
        });
      } else {
        return;
      }
      toast.success("Beneficiary saved");
      setShowSave(false);
    } catch {
      toast.error("Could not save");
    }
  };


  return (
    <div className="min-h-[100dvh] w-full flex justify-center" style={{ backgroundColor: "#1f6e57" }}>
      <div
        className="relative w-full max-w-md min-h-[100dvh] text-white flex flex-col animate-screen-in success-compact"
        style={{ backgroundColor: "#1f6e57" }}
      >
        {/* Scrollable content area */}
        <div className="success-scroll flex flex-col">
          {/* Top bar */}
          <div className="px-5 pt-4 flex items-center justify-end">
            <button className="inline-flex items-center gap-2 rounded-full border border-white/30 px-3 py-1.5 text-sm">
              <span className="h-5 w-5 rounded grid place-items-center bg-orange-400 text-[10px] font-bold text-white">M</span>
              Mcoins Zone
            </button>
          </div>

          {/* Check icon */}
          <div className="mt-5 grid place-items-center">
            <div className="success-check h-20 w-20 rounded-full bg-white grid place-items-center">
              <Check className="h-10 w-10" style={{ color: "#1f6e57" }} strokeWidth={3} />
            </div>
          </div>

          <h1 className="success-title mt-4 text-center text-xl font-bold">{settings.successMessage}</h1>

          <div className="success-meta mt-4 text-center text-sm flex items-center justify-center gap-2">
            <span className="font-semibold">Paid in a flash</span>
            <span className="text-orange-300">⚡</span>
            <span className="opacity-50">|</span>
            <span className="opacity-90">{time}, {date}</span>
          </div>

          {/* Recipient card */}
          <div className="success-card mx-5 mt-5 rounded-3xl p-6 text-center" style={{ backgroundColor: "#175044", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)" }}>
            <div className="font-bold text-lg">{txn.beneficiaryName}</div>
            <div className="text-sm text-white/70 mt-1 truncate">
              {txn.upiId ?? (txn.accountNumber ? `${txn.bankName} • xx${txn.accountNumber.slice(-4)}` : txn.bankName)}
            </div>
            <div className="success-amount mt-5 text-4xl font-bold tracking-tight">{formatINR(txn.amount)}</div>
            <Link
              to="/history/$txnId"
              params={{ txnId: txn.id }}
              className="success-view mt-5 inline-block text-white font-semibold underline underline-offset-4"
            >
              View Details
            </Link>
          </div>

          {/* Save beneficiary prompt */}
          {showSave && (
            <div className="mx-5 mt-3 rounded-2xl bg-white/10 backdrop-blur p-3 flex items-center gap-3">
              <div className="flex-1 text-sm">
                <div className="font-semibold">Save as beneficiary?</div>
                <div className="text-white/70 text-xs">Quickly pay {txn.beneficiaryName} next time.</div>
              </div>
              <button onClick={() => setShowSave(false)} className="text-sm px-3 py-1.5 rounded-lg border border-white/30">
                Skip
              </button>
              <button onClick={saveAsBenf} className="text-sm px-3 py-1.5 rounded-lg bg-white text-[#1f6e57] font-semibold">
                Save
              </button>
            </div>
          )}

          {/* Rewards / Ad */}
          <div className="success-ad mx-5 mt-4 rounded-2xl bg-white/95 text-foreground p-4 text-center">
            <div className="mx-auto h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-200 to-indigo-100 grid place-items-center text-indigo-600 font-bold">
              M
            </div>
            <div className="mt-2 font-bold">Win from ₹2,00,000</div>
            <div className="text-xs text-muted-foreground">Valid on verified merchant payments</div>
            <button
              onClick={() => nav({ to: "/" })}
              className="mt-2 font-semibold underline underline-offset-4"
            >
              Pay Again
            </button>
          </div>

          <div className="success-foot mt-6 flex flex-col items-center gap-2 pb-4">
            <img
              src={upiPoweredStrip.url}
              alt="RuPay · Powered by UPI"
              className="success-rupay h-[54px] w-auto opacity-90"
            />
            <div className="text-xs text-white/70">{txn.fromBankName === "Federal Bank" ? "\n" : (txn.fromBankName ?? "HDFC Bank")}</div>
          </div>
        </div>

        {/* Bottom actions – sticky within the flex column so they always stay visible */}
        <div
          className="sticky bottom-0 w-full px-5 pt-3 pb-safe flex gap-3"
          style={{ backgroundColor: "#1f6e57", boxShadow: "0 -8px 20px -12px rgba(0,0,0,0.35)" }}
        >
          <button
            onClick={() => shareReceipt(txn)}
            className="flex-1 rounded-2xl border border-white/40 text-white font-semibold py-3 inline-flex items-center justify-center gap-2"
          >
            Share <Share2 className="h-4 w-4" />
          </button>

          <Link
            to="/"
            className="flex-1 rounded-2xl border border-white text-white font-semibold py-3 text-center"
          >
            Done
          </Link>
        </div>
      </div>
    </div>
  );
}
