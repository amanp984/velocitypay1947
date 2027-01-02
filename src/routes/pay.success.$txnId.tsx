import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { Check, Share2, Copy, HelpCircle, ArrowUpRight, Wallet } from "lucide-react";
import {
  findBeneficiaryByAccount,
  findBeneficiaryByUpi,
  formatINR,
  getTransaction,
  saveBeneficiary,
  maskAccount,
  type Transaction,
} from "@/lib/upi-store";
import { getBank, getBankByName } from "@/lib/banks";
import { BankLogo } from "@/components/upi/BankLogo";
import { shareReceipt } from "@/lib/receipt-image";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { ReceiptIntScreen } from "@/components/upi/ReceiptIntScreen";
import { PaymentResultScreen } from "@/components/upi/PaymentResultScreen";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { TrxnIntReceipt } from "@/components/upi/TrxnIntReceipt";
import { TrxnIntFailure } from "@/components/upi/TrxnIntFailure";
import { NaaaviiTransactionView } from "@/components/upi/NaaaviiTransactionView";
import { PhonePeFailureResult, PhonePeTransactionView } from "@/components/upi/PhonePeInterface";
import { resolveTransactionInterface } from "@/lib/transaction-interface";
import { shouldUsePhonePeFailure } from "@/lib/phone-pe-failure";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";
import { Button } from "@/components/ui/button";
import type { SuccessConfig } from "@/lib/success-config";
import upiPoweredStrip from "@/assets/upi-powered-strip.png.asset.json";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PaytmTransactionScreen } from "@/components/upi/PaytmInterface";
import { statusUi } from "@/lib/txn-status";


export const Route = createFileRoute("/pay/success/$txnId")({
  head: () => ({ meta: [
    { title: "Payment Result — FreedomPay" },
    { name: "description", content: "Review the saved outcome of a simulated UPI payment with its receipt details." },
    { property: "og:title", content: "Payment Result — FreedomPay" },
    { property: "og:description", content: "Review the saved outcome of a simulated UPI payment with its receipt details." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Success,
});

function Success() {
  const { txnId } = useParams({ from: "/pay/success/$txnId" });
  const [hydrated, setHydrated] = useState(false);
  const txn = hydrated ? getTransaction(txnId) : undefined;
  const settings = useAppSettings();
  const [showSave, setShowSave] = useState(false);

  useEffect(() => setHydrated(true), []);

  useEffect(() => {
    if (!txn) return;
    if (txn.upiId && !findBeneficiaryByUpi(txn.upiId)) setShowSave(true);
    else if (txn.accountNumber && !findBeneficiaryByAccount(txn.accountNumber)) setShowSave(true);
  }, [txn]);

  if (!txn) {
    return <div className="min-h-[100dvh] grid place-items-center text-sm">Loading…</div>;
  }

  const saveAsBenf = async () => {
    try {
      if (txn.upiId) {
        await saveBeneficiary({ name: txn.beneficiaryName, bankId: "upi", bankName: "UPI", accountNumber: txn.upiId });
      } else if (txn.accountNumber) {
        await saveBeneficiary({
          name: txn.beneficiaryName, bankId: txn.bankId, bankName: txn.bankName, accountNumber: txn.accountNumber,
        });
      } else return;
      toast.success("Beneficiary saved");
      setShowSave(false);
    } catch { toast.error("Could not save"); }
  };

  return (
    <SuccessScreenRenderer
      txn={txn}
      settings={settings}
      showSave={showSave}
      onSaveBenf={saveAsBenf}
      onDismissSave={() => setShowSave(false)}
    />
  );
}

/* =========================================================================
 * Shared renderer — used by the live route AND admin live-preview.
 * Picks a template based on `settings.successConfig.template` and applies
 * per-section visibility toggles.
 * ========================================================================= */
export function SuccessScreenRenderer({
  txn, settings, showSave = false, onSaveBenf, onDismissSave, previewMode = false,
}: {
  txn: Transaction;
  settings: AppSettings;
  showSave?: boolean;
  onSaveBenf?: () => void;
  onDismissSave?: () => void;
  previewMode?: boolean;
}) {
  const target = resolveTransactionInterface(settings.transactionInterface, settings.trxnInt.active);
  if (!previewMode && isPaytmGloballyActive(settings)) return <PaytmTransactionScreen txn={txn} settings={settings} mode="result" extraSlot={showSave ? (
    <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl border border-border bg-muted/50 p-3">
      <span className="flex-1 text-sm font-semibold">Save as beneficiary?</span>
      <Button type="button" variant="outline" size="sm" onClick={onDismissSave}>Skip</Button>
      <Button type="button" size="sm" onClick={onSaveBenf}>Save</Button>
    </div>
  ) : null} />;
  if (!previewMode && isPhonePeGloballyActive(settings)) {
    if (txn.status !== "success") return <PhonePeFailureResult txn={txn} settings={settings} previewMode={previewMode} />;
    return <PhonePeTransactionView txn={txn} settings={settings} mode="success" extraSlot={showSave ? (
      <div className="flex items-center gap-3 rounded-md border border-border bg-muted/50 p-3">
        <span className="flex-1 text-sm font-semibold">Save as beneficiary?</span>
        <Button type="button" variant="outline" size="sm" onClick={onDismissSave}>Skip</Button>
        <Button type="button" size="sm" onClick={onSaveBenf}>Save</Button>
      </div>
    ) : null} />;
  }
  if (txn.status !== "success") {
    if (shouldUsePhonePeFailure(settings.trxnInt.enabled, target.kind, txn.status)) {
      return <PhonePeFailureResult txn={txn} settings={settings} previewMode={previewMode} />;
    }
    if (settings.trxnInt.enabled) return <TrxnIntFailure txn={txn} settings={settings} presetKey={settings.trxnInt.activeFailed} previewMode={previewMode} />;
    return <PaymentResultScreen txn={txn} previewMode={previewMode} />;
  }

  if (settings.trxnInt.enabled && target.kind === "phone-pe") {
    return <PhonePeTransactionView txn={txn} settings={settings} mode="success" extraSlot={showSave && !previewMode ? (
      <div className="flex items-center gap-3 rounded-md border border-border bg-muted/50 p-3">
        <span className="flex-1 text-sm font-semibold">Save as beneficiary?</span>
        <Button type="button" variant="outline" size="sm" onClick={onDismissSave}>Skip</Button>
        <Button type="button" size="sm" onClick={onSaveBenf}>Save</Button>
      </div>
    ) : null} />;
  }

  if (settings.trxnInt.enabled && target.kind === "naaavii") {
    return <NaaaviiTransactionView txn={txn} mode="receipt" purePhoneStyle={target.purePhoneStyle} extraSlot={showSave && !previewMode ? (
      <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/50 p-3">
        <span className="flex-1 text-sm font-semibold">Save as beneficiary?</span>
        <button type="button" onClick={onDismissSave} className="rounded-md border border-border px-3 py-1.5 text-sm">Skip</button>
        <button type="button" onClick={onSaveBenf} className="rounded-md border border-primary bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">Save</button>
      </div>
    ) : null} />;
  }

  if (settings.trxnInt.enabled && target.kind === "trxn-int") {
    return (
      <TrxnIntReceipt
        txn={txn}
        settings={settings}
        presetKey={target.presetKey}
        previewMode={previewMode}
        extraSlot={
          showSave && !previewMode ? (
            <div className="flex items-center gap-3 rounded-2xl border border-border/40 bg-black/5 p-3">
              <span className="flex-1 text-sm font-semibold">Save as beneficiary?</span>
              <button onClick={onDismissSave} className="rounded-lg border border-current px-3 py-1.5 text-sm">Skip</button>
              <button onClick={onSaveBenf} className="rounded-lg border border-current px-3 py-1.5 text-sm font-semibold">Save</button>
            </div>
          ) : null
        }
      />
    );
  }

  if (settings.receiptInt.enabled) {
    return (
      <ReceiptIntScreen
        txn={txn}
        settings={settings}
        previewMode={previewMode}
        extraSlot={
          showSave && !previewMode ? (
            <div className="flex items-center gap-3 rounded-2xl border border-border/40 bg-black/5 p-3">
              <span className="flex-1 text-sm font-semibold">Save as beneficiary?</span>
              <button onClick={onDismissSave} className="rounded-lg border border-current px-3 py-1.5 text-sm">Skip</button>
              <button onClick={onSaveBenf} className="rounded-lg border border-current px-3 py-1.5 text-sm font-semibold">Save</button>
            </div>
          ) : null
        }
      />
    );
  }

  const cfg = settings.successConfig;
  const template = cfg.template;

  const props = { txn, settings, cfg, showSave, onSaveBenf, onDismissSave, previewMode };

  switch (template) {
    case "interface2": return <TemplatePhonePe {...props} />;
    case "interface3": return <TemplateNavi {...props} />;
    case "interface4": return <TemplateGPay {...props} />;
    case "interface5": return <TemplateCustom {...props} />;
    case "interface1":
    default: return <TemplateFreedomPay {...props} />;
  }
}

type TplProps = {
  txn: Transaction;
  settings: AppSettings;
  cfg: SuccessConfig;
  showSave: boolean;
  onSaveBenf?: () => void;
  onDismissSave?: () => void;
  previewMode: boolean;
};

function useFormatted(txn: Transaction) {
  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });
  const dateFull = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
  return { time, date, dateFull };
}

function copyText(label: string, val: string) {
  try { navigator.clipboard.writeText(val); toast.success(`${label} copied`); } catch { /* preview mode */ }
}

function SimulationDisclosure({ txn, className = "" }: { txn: Transaction; className?: string }) {
  return (
    <div className={`text-center text-[10px] leading-relaxed ${className}`}>
      <p>{statusUi(txn.status).message}</p>
      <p className="mt-1 font-bold">TEST TRANSACTION · NOT BANK CONFIRMED · NO REAL BANK OR UPI TRANSFER WAS MADE</p>
      <p className="mt-1 break-all">App reference · {txn.txnId}</p>
    </div>
  );
}

/* =============== Interface 1 – Current FreedomPay (green) ================ */
function TemplateFreedomPay({ txn, settings, cfg, showSave, onSaveBenf, onDismissSave, previewMode }: TplProps) {
  const { time, date } = useFormatted(txn);
  const nav = useNavigate();
  const bg = settings.successBg || "#1f6e57";
  const cardBg = settings.successCardBg || "#175044";
  const iconColor = settings.successIconColor || "#1f6e57";
  const s = cfg.sections;

  const bottomHref = previewMode ? undefined : "/";
  return (
    <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} min-h-[100dvh] w-full flex justify-center`} style={{ backgroundColor: bg }}>
      <div className="relative w-full max-w-md min-h-[100dvh] text-white flex flex-col animate-screen-in success-compact" style={{ backgroundColor: bg }}>
        <div className="success-scroll flex flex-col">
          <AppBrandingLockup settings={settings} background={false} foregroundColor="var(--primary-foreground)" className="px-5" />
          <div className="mt-3 grid place-items-center">
            <div className="success-check h-20 w-20 rounded-full bg-white grid place-items-center">
              <Check className="h-10 w-10" style={{ color: iconColor }} strokeWidth={3} />
            </div>
          </div>
          <h1 className="success-title mt-4 text-center text-xl font-bold">{settings.successMessage}</h1>
          {s.dateTime && (
            <div className="success-meta mt-4 text-center text-sm flex items-center justify-center gap-2">
              <span className="opacity-90">{time}, {date}</span>
            </div>
          )}
          <SimulationDisclosure txn={txn} className="mx-5 mt-3 text-white/80" />
          <div className="success-card mx-5 mt-5 rounded-3xl p-6 text-center" style={{ backgroundColor: cardBg }}>
            {s.paidTo && <div className="font-bold text-lg">{txn.beneficiaryName}</div>}
            {s.receiverDetails && (
              <div className="text-sm text-white/70 mt-1 truncate">
                {txn.upiId ? `UPI ID: ${txn.upiId}` : txn.accountNumber ? `${txn.bankName} • xx${txn.accountNumber.slice(-4)}` : txn.bankName}
              </div>
            )}
            {s.amount && <div className="success-amount mt-5 text-4xl font-bold tracking-tight">{formatINR(txn.amount)}</div>}
            {s.utr && (
              <button onClick={() => copyText("UTR", txn.utr)} className="mt-3 inline-flex items-center gap-1.5 text-xs text-white/80">
                UTR: {txn.utr} <Copy className="h-3 w-3" />
              </button>
            )}
            {!previewMode && (
              <Link to="/history/$txnId" params={{ txnId: txn.id }} className="success-view mt-4 block text-white font-semibold underline underline-offset-4">
                View Details
              </Link>
            )}
          </div>
          {s.fromAccount && (
            <div className="mx-5 mt-3 text-center text-xs text-white/80">
              Paid from {txn.fromBankName ?? "Bank"} {txn.fromAccountMasked ?? ""}
            </div>
          )}
          {showSave && !previewMode && (
            <div className="mx-5 mt-3 rounded-2xl bg-white/10 backdrop-blur p-3 flex items-center gap-3">
              <div className="flex-1 text-sm">
                <div className="font-semibold">Save as beneficiary?</div>
              </div>
              <button onClick={onDismissSave} className="text-sm px-3 py-1.5 rounded-lg border border-white/30">Skip</button>
              <button onClick={onSaveBenf} className="text-sm px-3 py-1.5 rounded-lg bg-white text-[#1f6e57] font-semibold">Save</button>
            </div>
          )}
          <div className="success-foot mt-6 flex flex-col items-center gap-2 pb-4">
            <img src={upiPoweredStrip.url} alt="RuPay · Powered by UPI" className="success-rupay h-[54px] w-auto opacity-90" />
            <div className="text-xs text-white/70">{txn.fromBankName ?? "HDFC Bank"}</div>
          </div>
        </div>
        <div className="sticky bottom-0 w-full px-5 pt-3 pb-safe flex gap-3" style={{ backgroundColor: bg }}>
          {s.viewBalance && !previewMode && (
            <Link to="/balance" className="flex-1 rounded-2xl border border-white/40 text-white font-semibold py-3 text-center">Balance</Link>
          )}
          {s.payAgain && !previewMode && (
            <button onClick={() => nav({ to: "/" })} className="flex-1 rounded-2xl border border-white/40 text-white font-semibold py-3">Pay Again</button>
          )}
          {s.shareButton && (
            <button onClick={() => !previewMode && shareReceipt(txn)} className="flex-1 rounded-2xl border border-white/40 text-white font-semibold py-3 inline-flex items-center justify-center gap-2">
              Share <Share2 className="h-4 w-4" />
            </button>
          )}
          {bottomHref && !previewMode && (
            <Link to={bottomHref} className="flex-1 rounded-2xl border border-white text-white font-semibold py-3 text-center">Done</Link>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================ Interface 2 – PhonePe style (purple hero) ============== */
function TemplatePhonePe({ txn, settings, cfg, previewMode }: TplProps) {
  const { time, date } = useFormatted(txn);
  const s = cfg.sections;
  const nav = useNavigate();
  return (
    <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} min-h-[100dvh] w-full flex justify-center bg-background`}>
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col animate-screen-in">
        <div className="px-6 pb-6 pt-0 text-primary-foreground text-center" style={{ background: "linear-gradient(160deg,#5f259f,#3a1770)" }}>
          <AppBrandingLockup settings={settings} background={false} foregroundColor="var(--primary-foreground)" />
          <div className="mx-auto h-20 w-20 rounded-full bg-white/15 grid place-items-center ring-4 ring-white/20">
            <Check className="h-10 w-10 text-white" strokeWidth={3} />
          </div>
          <h1 className="mt-4 text-lg font-semibold">{settings.successMessage}</h1>
          {s.amount && <div className="mt-2 text-4xl font-bold">{formatINR(txn.amount)}</div>}
          {s.dateTime && <div className="mt-2 text-xs opacity-80">{time} · {date}</div>}
          <SimulationDisclosure txn={txn} className="mt-3 text-primary-foreground/80" />
        </div>
        <div className="flex-1 px-5 pt-5 space-y-4">
          {s.paidTo && (
            <div className="rounded-2xl border border-border p-4 flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-purple-100 grid place-items-center text-purple-700 font-bold">
                {txn.beneficiaryName.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-muted-foreground">PAID TO</div>
                <div className="font-semibold truncate">{txn.beneficiaryName}</div>
                {s.receiverDetails && (
                  <div className="text-xs text-muted-foreground truncate">
                    {txn.upiId ?? (txn.accountNumber && `${txn.bankName} • ${maskAccount(txn.accountNumber)}`)}
                  </div>
                )}
              </div>
            </div>
          )}
          {s.fromAccount && (
            <div className="rounded-2xl border border-border p-4">
              <div className="text-[11px] text-muted-foreground">DEBITED FROM</div>
              <div className="mt-1 flex items-center gap-2">
                <BankLogo bank={getBank(txn.fromBankId)} size="sm" />
                <span className="font-medium">{txn.fromBankName} {txn.fromAccountMasked}</span>
              </div>
            </div>
          )}
          {s.utr && (
            <div className="rounded-2xl border border-border p-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-muted-foreground">UTR</div>
                <div className="font-mono">{txn.utr}</div>
              </div>
              <button onClick={() => copyText("UTR", txn.utr)} className="text-purple-700 text-sm font-semibold inline-flex items-center gap-1">
                <Copy className="h-4 w-4" /> Copy
              </button>
            </div>
          )}
        </div>
        <div className="p-5 pb-safe grid grid-cols-2 gap-3">
          {s.shareButton && (
            <button onClick={() => !previewMode && shareReceipt(txn)} className="rounded-xl border border-border py-3 font-semibold inline-flex items-center justify-center gap-2">
              <Share2 className="h-4 w-4" /> Share
            </button>
          )}
          {s.payAgain && !previewMode && (
            <button onClick={() => nav({ to: "/" })} className="rounded-xl text-white py-3 font-semibold" style={{ backgroundColor: "#5f259f" }}>
              Pay Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================= Interface 3 – Navi style (clean white) ================ */
function TemplateNavi({ txn, settings, cfg, previewMode }: TplProps) {
  const { time, dateFull } = useFormatted(txn);
  const s = cfg.sections;
  const nav = useNavigate();
  return (
    <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} min-h-[100dvh] w-full flex justify-center bg-background`}>
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col animate-screen-in">
        <div className="pb-6 pt-0 text-center">
          <AppBrandingLockup settings={settings} background={false} />
          <div className="mx-auto h-24 w-24 rounded-full grid place-items-center" style={{ backgroundColor: "#e8f7ee" }}>
            <Check className="h-12 w-12" style={{ color: "#16a34a" }} strokeWidth={3} />
          </div>
          <h1 className="mt-5 text-lg font-medium text-muted-foreground">{settings.successMessage}</h1>
          {s.amount && <div className="mt-1 text-3xl font-bold">{formatINR(txn.amount)}</div>}
          <SimulationDisclosure txn={txn} className="mt-3 px-5 text-muted-foreground" />
        </div>
        <div className="mx-5 rounded-2xl bg-muted/50 p-5 space-y-3 text-sm">
          {s.paidTo && <Row k="To" v={txn.beneficiaryName} />}
          {s.receiverDetails && (
            <Row k={txn.upiId ? "UPI ID" : "Account"} v={txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : "-")} />
          )}
          {s.fromAccount && <Row k="From" v={`${txn.fromBankName ?? ""} ${txn.fromAccountMasked ?? ""}`} />}
          {s.dateTime && <Row k="Date" v={`${dateFull}, ${time}`} />}
          {s.utr && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">UTR</span>
              <button onClick={() => copyText("UTR", txn.utr)} className="font-mono inline-flex items-center gap-1.5">
                {txn.utr} <Copy className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
          )}
        </div>
        <div className="mt-auto p-5 pb-safe space-y-2">
          {s.shareButton && (
            <button onClick={() => !previewMode && shareReceipt(txn)} className="w-full rounded-xl border border-border py-3.5 font-semibold inline-flex items-center justify-center gap-2">
              <Share2 className="h-4 w-4" /> Share receipt
            </button>
          )}
          {s.payAgain && !previewMode && (
            <button onClick={() => nav({ to: "/" })} className="w-full rounded-xl bg-primary text-primary-foreground py-3.5 font-semibold">
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* =============== Interface 4 – Google Pay style (light card) ============= */
function TemplateGPay({ txn, settings, cfg, previewMode }: TplProps) {
  const { time, date } = useFormatted(txn);
  const s = cfg.sections;
  const nav = useNavigate();
  return (
    <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} min-h-[100dvh] w-full flex justify-center bg-muted/40`}>
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col animate-screen-in">
        <div className="px-6 pb-6 pt-0 text-center">
          <AppBrandingLockup settings={settings} background={false} />
          <div className="success-gpay-check mx-auto h-20 w-20 rounded-full bg-white shadow-md grid place-items-center">
            <Check className="h-10 w-10" style={{ color: "#1a73e8" }} strokeWidth={3} />
          </div>
          <h1 className="mt-4 text-xl font-semibold">{settings.successMessage}</h1>
          {s.dateTime && <div className="mt-1 text-xs text-muted-foreground">{time} · {date}</div>}
          <SimulationDisclosure txn={txn} className="mt-3 px-5 text-muted-foreground" />
        </div>
        <div className="success-gpay-card mx-5 rounded-3xl bg-white shadow-sm p-6 text-center">
          {s.paidTo && <div className="text-sm text-muted-foreground">Paid to</div>}
          {s.paidTo && <div className="mt-1 text-lg font-semibold">{txn.beneficiaryName}</div>}
          {s.amount && <div className="mt-3 text-4xl font-bold">{formatINR(txn.amount)}</div>}
          {s.receiverDetails && (
            <div className="mt-2 text-xs text-muted-foreground truncate">
              {txn.upiId ?? (txn.accountNumber ? `${txn.bankName} • ${maskAccount(txn.accountNumber)}` : txn.bankName)}
            </div>
          )}
        </div>
        <div className="success-gpay-card mx-5 mt-4 rounded-3xl bg-white shadow-sm p-5 space-y-3 text-sm">
          {s.fromAccount && (
            <div className="flex items-center gap-2">
              <BankLogo bank={getBank(txn.fromBankId)} size="sm" />
              <div>
                <div className="text-[11px] text-muted-foreground">FROM</div>
                <div className="font-medium">{txn.fromBankName} {txn.fromAccountMasked}</div>
              </div>
            </div>
          )}
          {s.utr && (
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] text-muted-foreground">UTR</div>
                <div className="font-mono">{txn.utr}</div>
              </div>
              <button onClick={() => copyText("UTR", txn.utr)} className="rounded-full border border-border px-3 py-1 text-xs inline-flex items-center gap-1">
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
          )}
        </div>
        <div className="mt-auto p-5 pb-safe grid grid-cols-2 gap-3">
          {s.shareButton && (
            <button onClick={() => !previewMode && shareReceipt(txn)} className="rounded-full border border-border py-3 font-semibold inline-flex items-center justify-center gap-2">
              <Share2 className="h-4 w-4" /> Share
            </button>
          )}
          {s.payAgain && !previewMode && (
            <button onClick={() => nav({ to: "/" })} className="rounded-full py-3 font-semibold text-white" style={{ backgroundColor: "#1a73e8" }}>
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ================ Interface 5 – Custom minimal (dark accent) ============= */
function TemplateCustom({ txn, settings, cfg, previewMode }: TplProps) {
  const { time, dateFull } = useFormatted(txn);
  const s = cfg.sections;
  const nav = useNavigate();
  const toBank = getBankByName(txn.bankName);
  return (
    <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} min-h-[100dvh] w-full flex justify-center bg-background`}>
      <div className="w-full max-w-md min-h-[100dvh] flex flex-col animate-screen-in">
        <div className="px-6 pb-6 pt-0 flex items-center justify-between">
          <div className="min-w-0 flex-1"><AppBrandingLockup settings={settings} background={false} foregroundColor="var(--foreground)" /></div>
          <button className="h-8 w-8 grid place-items-center rounded-full bg-muted"><HelpCircle className="h-4 w-4" /></button>
        </div>
        <div className="px-6 pt-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 grid place-items-center">
            <ArrowUpRight className="h-7 w-7 text-primary" strokeWidth={2.5} />
          </div>
          <h1 className="mt-6 text-3xl font-bold tracking-tight">{settings.successMessage}</h1>
          {s.amount && <div className="mt-2 text-2xl font-semibold text-muted-foreground">{formatINR(txn.amount)}</div>}
          <SimulationDisclosure txn={txn} className="mt-3 pr-6 text-muted-foreground" />
        </div>
        <div className="mx-6 mt-6 rounded-2xl border border-border p-5 space-y-3 text-sm">
          {s.paidTo && (
            <div className="flex items-center gap-3 pb-3 border-b border-border">
              <div className="h-10 w-10 rounded-full bg-primary/10 text-primary grid place-items-center font-bold">
                {txn.beneficiaryName.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <div className="font-semibold truncate">{txn.beneficiaryName}</div>
                {s.receiverDetails && (
                  <div className="text-xs text-muted-foreground truncate">
                    {txn.upiId ?? (txn.accountNumber && maskAccount(txn.accountNumber))} · {toBank?.name ?? txn.bankName}
                  </div>
                )}
              </div>
            </div>
          )}
          {s.fromAccount && <Row k="From" v={`${txn.fromBankName ?? ""} ${txn.fromAccountMasked ?? ""}`} />}
          {s.dateTime && <Row k="On" v={`${dateFull} · ${time}`} />}
          {s.utr && (
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">UTR</span>
              <button onClick={() => copyText("UTR", txn.utr)} className="font-mono inline-flex items-center gap-1.5">
                {txn.utr} <Copy className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
          )}
        </div>
        <div className="mt-auto p-6 pb-safe space-y-2">
          {s.shareButton && (
            <button onClick={() => !previewMode && shareReceipt(txn)} className="w-full rounded-xl border border-border py-3.5 font-semibold inline-flex items-center justify-center gap-2">
              <Share2 className="h-4 w-4" /> Share receipt
            </button>
          )}
          {s.viewBalance && !previewMode && (
            <button onClick={() => nav({ to: "/balance" })} className="w-full rounded-xl border border-border py-3.5 font-semibold inline-flex items-center justify-center gap-2">
              <Wallet className="h-4 w-4" /> View balance
            </button>
          )}
          {s.payAgain && !previewMode && (
            <button onClick={() => nav({ to: "/" })} className="w-full rounded-xl bg-primary text-primary-foreground py-3.5 font-semibold">
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium max-w-[60%] text-right truncate">{v}</span>
    </div>
  );
}
