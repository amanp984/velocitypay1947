import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, Copy, HelpCircle, Share2 } from "lucide-react";
import {
  buildDraftFrom,
  formatINR,
  maskAccount,
  setDraft,
  useTransactions,
  type Transaction,
} from "@/lib/upi-store";
import { getBank, getBankByName } from "@/lib/banks";
import { BankLogo } from "@/components/upi/BankLogo";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { shareReceipt } from "@/lib/receipt-image";
import { rupeesInWords } from "@/lib/amount-in-words";
import { toast } from "sonner";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { DETAILS_THEMES, type DetailsSectionKey } from "@/lib/details-config";
import { statusMeta } from "@/lib/screen-config";
import { statusUi } from "@/lib/txn-status";
import { mergeDetailsConfig, useTxnOverrides, type TxnOverride } from "@/lib/txn-overrides";
import { TrxnIntReceipt } from "@/components/upi/TrxnIntReceipt";
import { NaaaviiTransactionView } from "@/components/upi/NaaaviiTransactionView";
import { PhonePeFailureResult, PhonePeTransactionView } from "@/components/upi/PhonePeInterface";
import { resolveTransactionInterface } from "@/lib/transaction-interface";
import { shouldUsePhonePeFailure } from "@/lib/phone-pe-failure";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";
import { paymentMethodLabel } from "@/lib/upi-recipient";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { TrxnIntFailure } from "@/components/upi/TrxnIntFailure";
import { PaytmTransactionScreen } from "@/components/upi/PaytmInterface";

export const Route = createFileRoute("/history/$txnId")({
  head: () => ({
    meta: [
      { title: "Transaction Details — FreedomPay" },
      { name: "description", content: "Full UPI transaction receipt with UTR, sender, receiver and status details." },
      { property: "og:title", content: "Transaction Details — FreedomPay" },
      { property: "og:description", content: "Full UPI transaction receipt with UTR, sender, receiver and status details." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Details,
});

function Details() {
  const { txnId } = useParams({ from: "/history/$txnId" });
  const settings = useAppSettings();
  const overrides = useTxnOverrides();
  const txn = useTransactions().find((t) => t.id === txnId);

  if (!txn) {
    return (
      <div className="min-h-screen w-full bg-muted/40 flex justify-center">
        <div className="max-w-md w-full bg-background p-6 text-sm">Transaction not found.</div>
      </div>
    );
  }
  const target = resolveTransactionInterface(settings.transactionInterface, settings.trxnInt.active);
  if (isPaytmGloballyActive(settings)) return <PaytmTransactionScreen txn={txn} settings={settings} mode="details" />;
  if (isPhonePeGloballyActive(settings)) {
    if (txn.status !== "success") return <PhonePeFailureResult txn={txn} settings={settings} />;
    return <PhonePeTransactionView txn={txn} settings={settings} mode="details" />;
  }
  if (txn.status !== "success" && settings.trxnInt.enabled) {
    if (shouldUsePhonePeFailure(settings.trxnInt.enabled, target.kind, txn.status)) {
      return <PhonePeFailureResult txn={txn} settings={settings} />;
    }
    return <TrxnIntFailure txn={txn} settings={settings} presetKey={settings.trxnInt.activeFailed} />;
  }
  if (settings.trxnInt.enabled && target.kind === "phone-pe") return <PhonePeTransactionView txn={txn} settings={settings} mode="details" />;
  if (settings.trxnInt.enabled && target.kind === "naaavii") return <NaaaviiTransactionView txn={txn} mode="details" purePhoneStyle={target.purePhoneStyle} />;
  if (settings.trxnInt.enabled && target.kind === "trxn-int") {
    return <TrxnIntReceipt txn={txn} settings={settings} presetKey={target.presetKey} />;
  }
  return <DetailsScreenRenderer txn={txn} settings={settings} override={overrides[txnId]} />;
}

/**
 * Renders the receipt/transaction-details screen honoring the admin
 * detailsConfig (template + per-field visibility toggles). Exported for
 * use in the admin live preview.
 */
export function DetailsScreenRenderer({
  txn,
  settings,
  previewMode = false,
  override,
}: {
  txn: Transaction;
  settings: AppSettings;
  previewMode?: boolean;
  override?: TxnOverride;
}) {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const L = settings.screens.labels;
  const sMeta = statusMeta(txn.status);
  const cfg = mergeDetailsConfig(settings.detailsConfig, override);
  const show = (k: DetailsSectionKey) => cfg.sections[k];
  const baseTheme = DETAILS_THEMES[cfg.template];
  const theme = override?.receiptAccent
    ? { ...baseTheme, accent: override.receiptAccent, amountColor: baseTheme.amountColor }
    : baseTheme;

  const fromBank = txn.fromBankId ? getBank(txn.fromBankId) : undefined;
  const toBank = getBankByName(txn.bankName);
  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  const date = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;

  const copy = (label: string, val: string) => {
    if (previewMode) return;
    navigator.clipboard.writeText(val);
    toast.success(`${label} copied`);
  };

  const payAgain = () => {
    if (previewMode) return;
    setDraft(
      buildDraftFrom({
        recipientName: txn.beneficiaryName,
        accountNumber: txn.accountNumber,
        upiId: txn.upiId,
        bankId: txn.bankId,
        bankName: txn.bankName,
      }),
    );
    nav({ to: "/pay/amount" });
  };

  const hasAnyReceiver =
    show("receiverName") || show("receiverBank") || show("receiverAccount");
  const hasAnySender = show("senderBank") || show("senderAccount");
  const hasAnyMeta =
    show("receiverName") ||
    show("receiverBank") ||
    show("receiverAccount") ||
    show("senderBank") ||
    show("senderAccount") ||
    show("amount") ||
    show("amountInWords") ||
    show("date") ||
    show("time") ||
    show("status") ||
    show("paymentMode");
  const hasAnyAction = show("shareButton") || show("raiseComplaint");

  return (
    <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} min-h-screen w-full bg-muted/40 flex justify-center`}>
      <div className="relative w-full max-w-md min-h-screen bg-background pb-28">
        {/* Header */}
        {show("header") && (
          <div className="px-5 pt-0 pb-6" style={{ backgroundColor: theme.headerBg }}>
            <AppBrandingLockup settings={settings} background={false} foregroundColor={theme.amountColor} className="mb-2" />
            <div className="flex items-center justify-between">
              <Link to="/history" className="h-10 w-10 -ml-2 grid place-items-center rounded-full hover:bg-foreground/5" style={{ color: theme.amountColor }}>←</Link>
              <button className="h-10 w-10 grid place-items-center rounded-full hover:bg-foreground/5" style={{ color: theme.amountColor }}>
                <HelpCircle className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-2">
              {show("status") && (
                <div className="text-sm opacity-90" style={{ color: theme.amountColor }}>
                  {statusUi(txn.status).title}
                </div>
              )}
              {show("amount") && (
                <div className="mt-2 flex items-center gap-3">
                  <h1 className="text-5xl font-bold tracking-tight" style={{ color: theme.amountColor }}>{formatINR(txn.amount)}</h1>
                  <span className="h-7 w-7 rounded-full bg-white grid place-items-center" style={{ color: theme.accent }}>
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              )}
              {(show("date") || show("time")) && (
                <div className="mt-2 text-xs opacity-80" style={{ color: theme.amountColor }}>
                  {show("time") ? time : ""}{show("time") && show("date") ? ", " : ""}{show("date") ? date : ""}
                </div>
              )}
              <p className="mt-2 text-xs opacity-80" style={{ color: theme.amountColor }}>{statusUi(txn.status).message}</p>
            </div>
            {show("paidToChip") && (
              <div className="mt-4 inline-flex rounded-2xl px-4 py-2.5 text-sm font-medium shadow-sm"
                style={{ backgroundColor: theme.chipBg, color: theme.amountColor }}>
                Pay To {txn.beneficiaryName}
              </div>
            )}
          </div>
        )}

        {/* TO / FROM card */}
        {(hasAnyReceiver || hasAnySender || show("payAgain") || show("viewBalance")) && (
          <div className="mx-4 mt-4 rounded-3xl border border-border bg-card p-5">
            {hasAnyReceiver && (
              <>
                <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">TO</div>
                <div className="mt-2 flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    {show("receiverName") && <div className="font-bold truncate">{txn.beneficiaryName}</div>}
                    {(show("receiverBank") || show("receiverAccount")) && (
                      <div className="text-xs text-muted-foreground truncate">
                        {txn.upiId
                          ? txn.upiId
                          : `${show("receiverBank") ? txn.bankName : ""}${show("receiverBank") && show("receiverAccount") && txn.accountNumber ? " • " : ""}${show("receiverAccount") && txn.accountNumber ? maskAccount(txn.accountNumber) : ""}`}
                      </div>
                    )}
                  </div>
                  {show("payAgain") && (
                    <button onClick={payAgain} className="text-sm font-semibold underline" style={{ color: theme.accent }}>
                      Pay again
                    </button>
                  )}
                </div>
              </>
            )}

            {hasAnyReceiver && hasAnySender && <div className="my-4 border-t border-border" />}

            {hasAnySender && (
              <>
                <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">FROM</div>
                <div className="mt-2 flex items-center gap-2">
                  {fromBank ? (
                    <BankLogo bank={fromBank} size="sm" />
                  ) : (
                    <span className="h-5 w-7 rounded grid place-items-center text-[9px] text-white bg-bank">●</span>
                  )}
                  <span className="uppercase text-sm font-medium">
                    {show("senderBank") ? (txn.fromBankName ?? "BANK") : ""}{" "}
                    {show("senderAccount") ? (txn.fromAccountMasked ?? "") : ""}
                  </span>
                </div>
              </>
            )}
            {show("viewBalance") && (
              <Link to="/balance" className="mt-3 inline-block text-sm font-semibold underline" style={{ color: theme.accent }}>
                View balance
              </Link>
            )}
          </div>
        )}

        {/* UTR — primary reference, BHIM style */}
        {show("utr") && (
          <div className="mx-4 mt-4 rounded-3xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
            <CopyField label="Simulated UTR / reference" value={txn.utr} onCopy={() => copy("Simulated UTR / reference", txn.utr)} />
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${sMeta.tone}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${sMeta.dot}`} /> {sMeta.label}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
              <div>
                <div className="text-[11px] text-muted-foreground">App transaction reference</div>
                <button onClick={() => copy("App transaction reference", txn.txnId)} className="mt-0.5 break-all text-left font-medium">
                  {txn.txnId}
                </button>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-muted-foreground">Date &amp; Time</div>
                <div className="mt-0.5 font-medium">{date}, {time}</div>
              </div>
            </div>
          </div>
        )}

        {/* Expandable More Details */}
        {hasAnyMeta && (
          <div className="mx-4 mt-4 overflow-hidden rounded-3xl border border-border bg-card">
            <button
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="flex w-full items-center justify-between px-5 py-4 text-sm font-semibold"
            >
              {open ? L.lessDetails : L.moreDetails}
              <ChevronDown
                className="h-4 w-4 transition-transform duration-300"
                style={{ transform: open ? "rotate(180deg)" : "none", color: theme.accent }}
              />
            </button>
            <div
              className="grid transition-all duration-300 ease-out"
              style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
            >
              <div className="overflow-hidden">
                <div className="space-y-3 border-t border-border px-5 py-4">
                  {show("receiverName") && <DetailRow label="Receiver Name" value={txn.beneficiaryName} />}
                  {show("receiverBank") && <DetailRow label="Receiver Bank" value={txn.bankName || "UPI"} />}
                  {show("receiverAccount") && (
                    <DetailRow label={txn.upiId ? "UPI ID" : "Receiver Account"} value={txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : "UPI")} />
                  )}
                  {show("senderBank") && <DetailRow label="Sender Bank" value={txn.fromBankName ?? "Bank"} />}
                  {show("senderAccount") && <DetailRow label="Sender Account" value={txn.fromAccountMasked ?? ""} />}
                  {show("amount") && <DetailRow label="Amount" value={formatINR(txn.amount)} />}
                  {show("amountInWords") && <DetailRow label="Amount in Words" value={rupeesInWords(txn.amount)} />}
                  {show("date") && <DetailRow label="Date" value={date} />}
                  {show("time") && <DetailRow label="Time" value={time} />}
                  {show("status") && <DetailRow label="Status" value={sMeta.label} />}
                  {show("paymentMode") && <DetailRow label="Payment Mode" value={override?.paymentMode ?? paymentMethodLabel(txn.paymentMethod, txn.upiId)} />}
                  <DetailRow label="Remarks" value={txn.note ?? ""} />
                </div>
              </div>
            </div>
          </div>
        )}

        {settings.banner.showOnDetails && (
          <div className="mx-4 mt-4">
            <PromoBanner config={settings.banner} />
          </div>
        )}

        {show("footer") && (
          <div className="mt-6 px-5 text-center text-xs text-muted-foreground">
            {settings.appName || "Application"} · Simulated transaction
          </div>
        )}

        <p className="mx-4 mt-4 rounded-lg bg-muted px-3 py-2 text-center text-[10px] font-bold text-muted-foreground">
          TEST TRANSACTION · NOT BANK CONFIRMED · NO REAL BANK OR UPI TRANSFER WAS MADE
        </p>

        {/* Bottom actions */}
        {hasAnyAction && (
          <div className={`${previewMode ? "sticky" : "fixed"} bottom-0 left-1/2 ${previewMode ? "" : "-translate-x-1/2"} w-full max-w-md bg-background border-t border-border px-5 py-4 flex gap-3`}>
            {show("raiseComplaint") && (
              <button
                onClick={() => !previewMode && toast.info("Complaint flow coming soon")}
                className="flex-1 rounded-2xl border font-semibold py-3.5"
                style={{ borderColor: theme.accent, color: theme.accent }}
              >
                Raise complaint
              </button>
            )}
            {show("shareButton") && (
              <button
                onClick={() => !previewMode && shareReceipt(txn)}
                className="flex-1 rounded-2xl text-white font-semibold py-3.5 inline-flex items-center justify-center gap-2"
                style={{ backgroundColor: theme.accent }}
              >
                Share <Share2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function CopyField({ label, value, onCopy }: { label: string; value: string; onCopy: () => void }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <button onClick={onCopy} className="mt-1 inline-flex items-center gap-2 text-base font-medium tracking-wide">
        {value} <Copy className="h-4 w-4 text-muted-foreground" />
      </button>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[58%] text-right font-medium break-words">{value}</span>
    </div>
  );
}
