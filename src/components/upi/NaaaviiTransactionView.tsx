import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, CircleAlert, Clock3, Copy, HelpCircle, ReceiptText, Share2, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { formatINR, maskAccount, setDraft, buildDraftFrom, type Transaction } from "@/lib/upi-store";
import { statusUi } from "@/lib/txn-status";
import { shareReceipt } from "@/lib/receipt-image";
import { getBankByName } from "@/lib/banks";
import { useAppSettings } from "@/lib/app-settings";
import { paymentMethodLabel } from "@/lib/upi-recipient";
import { AppBrandingLockup } from "@/components/upi/AppBranding";

type ViewMode = "details" | "receipt";

export function NaaaviiTransactionView({
  txn,
  mode,
  extraSlot,
  purePhoneStyle = false,
  previewMode = false,
}: {
  txn: Transaction;
  mode: ViewMode;
  extraSlot?: ReactNode;
  purePhoneStyle?: boolean;
  previewMode?: boolean;
}) {
  const nav = useNavigate();
  const settings = useAppSettings();
  const senderBank = useBankRecord(txn.fromBankId);
  const receiverBank = useBankRecord(txn.bankId);
  const status = statusUi(txn.status);
  const dt = new Date(txn.createdAt);
  const dateTime = `${dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · ${dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}`;
  const reference = txn.accountNumber ? maskAccount(txn.accountNumber) : "";
  const isSuccess = txn.status === "success";
  const statusClass = isSuccess
    ? "bg-success-surface text-success"
    : txn.status === "failed"
      ? "bg-destructive/10 text-destructive"
      : "bg-warning-surface text-warning";
  const StatusIcon = isSuccess ? Check : txn.status === "failed" ? CircleAlert : Clock3;

  if (purePhoneStyle) return <PurePhoneTransactionView txn={txn} mode={mode} extraSlot={extraSlot} previewMode={previewMode} />;

  const payAgain = () => {
    if (previewMode) return;
    setDraft(buildDraftFrom({
      recipientName: txn.beneficiaryName,
      accountNumber: txn.accountNumber,
      upiId: txn.upiId,
      bankId: txn.bankId,
      bankName: txn.bankName,
    }));
    nav({ to: "/pay/amount" });
  };

  const copy = async (label: string, value: string) => {
    if (previewMode) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`);
    }
  };

  return (
    <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} min-h-[100dvh] w-full bg-background text-foreground naaavii-page`}>
      <div className="mx-auto w-full max-w-2xl px-4 pb-28 sm:px-6">
        <AppBrandingLockup settings={settings} className="border-b border-border" />
        <header className="flex items-center justify-between gap-3 border-b border-border py-4">
          <Link
            to={mode === "details" ? "/history" : "/"}
            className="naaavii-transition inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground hover:bg-muted"
            aria-label={mode === "details" ? "Back to transaction history" : "Back to home"}
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold">
              {mode === "receipt" ? isSuccess ? "Payment successful" : status.title : "Transaction details"}
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground">{dateTime}</p>
            <p className="mt-1 text-[10px] text-muted-foreground">{status.message}</p>
          </div>
          <span className="rounded-md bg-muted px-2 py-1 text-[10px] font-semibold text-muted-foreground">DEMO</span>
        </header>

        <main className="space-y-4 py-5">
          <section className="naaavii-transition rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className={`naaavii-status inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${statusClass}`}>
                <StatusIcon className="h-4 w-4" aria-hidden="true" />
                {status.label}
              </span>
              <span className="text-xs text-muted-foreground">Simulated transaction</span>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">{txn.type === "sent" ? "Paid to" : "Received from"}</p>
            <div className="mt-2 flex items-center gap-3">
              <BankLogo bank={receiverBank} size="lg" />
              <div className="min-w-0 flex-1">
                <h2 className="break-words text-lg font-bold">{txn.beneficiaryName}</h2>
                {txn.accountNumber && <p className="break-all text-sm text-muted-foreground">{reference}</p>}
                {txn.upiId && <p className="break-all text-sm text-muted-foreground">UPI ID: {txn.upiId}</p>}
                <p className="break-words text-sm text-muted-foreground">{receiverBank?.name ?? txn.bankName ?? (txn.upiId ? "UPI recipient" : "Recipient")}</p>
              </div>
              <p className="shrink-0 text-right text-xl font-bold tabular-nums">{formatINR(txn.amount)}</p>
            </div>
            {txn.note && <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">{txn.note}</p>}
          </section>

          <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-card">
            <h2 className="text-sm font-bold">Payment information</h2>
            <div className="mt-3 divide-y divide-border">
              <DetailRow label="Payment method" value={paymentMethodLabel(txn.paymentMethod, txn.upiId)} />
              {txn.txnId.trim() && <DetailRow label="App transaction reference" value={txn.txnId} copy={() => void copy("App transaction reference", txn.txnId)} />}
              {txn.utr.trim() && <DetailRow label="Simulated UTR / reference" value={txn.utr} copy={() => void copy("Simulated reference", txn.utr)} />}
              <DetailRow label="Date and time" value={dateTime} />
              <DetailRow label="Demo status" value={`${status.label} · simulated`} />
            </div>
          </section>

          <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-card">
            <h2 className="text-sm font-bold">{txn.type === "received" ? "Received through" : "Debited from"}</h2>
            <div className="mt-3 flex items-center gap-3">
              {senderBank && <BankLogo bank={senderBank} size="md" />}
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold">{txn.fromBankName ?? senderBank?.name ?? "Bank account"}</p>
              <p className="text-sm text-muted-foreground">{txn.fromAccountMasked ?? "Account details unavailable"}</p>
              </div>
              <Wallet className="ml-auto h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            </div>
          </section>

          <p className="rounded-lg bg-muted px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground">
            This is a simulated demo transaction. No actual bank or UPI transfer was made.
          </p>

          {extraSlot}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button onClick={payAgain} className="h-11 rounded-[var(--radius-button)]">
              Pay again <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={() => { if (!previewMode) void shareReceipt(txn, { demo: true }); }} className="h-11 rounded-[var(--radius-button)]">
              Share Demo Receipt <Share2 className="h-4 w-4" />
            </Button>
          </div>

          {mode === "receipt" && (
            <Link to="/history/$txnId" params={{ txnId: txn.id }} className="block text-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
              View transaction details
            </Link>
          )}
        </main>
      </div>
    </div>
  );
}

function DetailRow({ label, value, copy }: { label: string; value: string; copy?: () => void }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 py-3 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      {copy ? (
        <button type="button" onClick={copy} className="naaavii-transition inline-flex min-w-0 items-center gap-2 break-all text-right font-medium hover:text-primary">
          {value}<Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      ) : <span className="min-w-0 break-words text-right font-medium">{value}</span>}
    </div>
  );
}


function PurePhoneTransactionView({ txn, mode, extraSlot, previewMode = false }: {
  txn: Transaction;
  mode: ViewMode;
  extraSlot?: ReactNode;
  previewMode?: boolean;
}) {
  const settings = useAppSettings();
  const [transferOpen, setTransferOpen] = useState(true);
  const nav = useNavigate();
  const receiverBank = useBankRecord(txn.bankId) ?? getBankByName(txn.bankName);
  const senderBank = useBankRecord(txn.fromBankId) ?? getBankByName(txn.fromBankName);
  const date = new Date(txn.createdAt);
  const time = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  const fullDate = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const receiverAccount = txn.accountNumber ? maskAccount(txn.accountNumber) : "";
  const successful = txn.status === "success";
  const status = statusUi(txn.status);
  const statusTitle = successful
    ? "Transaction Successful"
    : txn.status === "incomplete"
      ? "Incomplete Transaction"
      : `Transaction ${status.label}`;
  const headerTone = successful ? "bg-success text-success-foreground" : txn.status === "failed" ? "bg-destructive text-destructive-foreground" : "bg-warning text-foreground";

  const copyValue = async (label: string, value: string) => {
    if (!value || previewMode) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`);
    }
  };

  const payAgain = () => {
    if (previewMode) return;
    setDraft(buildDraftFrom({
      recipientName: txn.beneficiaryName,
      accountNumber: txn.accountNumber,
      upiId: txn.upiId,
      bankId: txn.bankId,
      bankName: txn.bankName,
    }));
    nav({ to: "/pay/amount" });
  };

  return (
    <div className="app-screen pure-phone-page min-h-[100dvh] w-full bg-muted/30 text-foreground">
      <main className="mx-auto min-h-[100dvh] w-full max-w-md pb-28">
        <header className={`flex min-h-20 items-center gap-4 px-4 py-3 ${headerTone}`}>
          <Link to={mode === "details" ? "/history" : "/"} aria-label={mode === "details" ? "Back to transaction history" : "Back to home"} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-foreground/10"><ArrowLeft className="h-6 w-6" /></Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold">{statusTitle}</h1>
            <p className="mt-0.5 text-sm opacity-90">{time} on {fullDate}</p>
            <p className="mt-1 text-[10px] opacity-90">{status.message}</p>
          </div>
          <span className="shrink-0 rounded-sm border border-current/30 px-1.5 py-1 text-[9px] font-bold">DEMO</span>
        </header>

        <p className="mx-3 mt-2 rounded-lg bg-muted px-3 py-2 text-center text-[10px] font-bold text-muted-foreground">SIMULATED TRANSACTION · NOT BANK CONFIRMED</p>

        <section className="mx-2 mt-3 rounded-xl bg-card px-4 py-4 shadow-sm">
          <h2 className="text-lg font-bold">{txn.type === "received" ? "Received from" : "Paid to"}</h2>
          <div className="mt-4 grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-start gap-3">
            <BankLogo bank={receiverBank} size="md" />
            <div className="min-w-0">
              <p className="break-words text-base font-medium">{txn.beneficiaryName}</p>
              {receiverAccount && <p className="mt-0.5 break-all text-sm text-muted-foreground">{receiverAccount}</p>}
              {txn.upiId && <p className="mt-0.5 break-all text-sm text-muted-foreground">UPI ID: {txn.upiId}</p>}
              <p className="mt-0.5 break-words text-sm text-muted-foreground">{receiverBank?.name ?? txn.bankName ?? (txn.upiId ? "UPI" : "Bank account")}</p>
            </div>
            <p className="shrink-0 text-right text-lg font-bold tabular-nums">{txn.type === "received" ? "+" : ""}{formatINR(txn.amount)}</p>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-y border-border py-3 text-xs text-muted-foreground">
            <span className="min-w-0">Payment route · {paymentMethodLabel(txn.paymentMethod, txn.upiId)}</span>
            <span className="shrink-0 text-warning">Simulated</span>
          </div>

          <Button type="button" variant="ghost" aria-expanded={transferOpen} onClick={() => setTransferOpen((open) => !open)} className="!h-auto w-full justify-between gap-3 rounded-none !bg-transparent py-4 text-left text-sm font-medium !text-foreground !shadow-none hover:!bg-muted">
            <span className="inline-flex items-center gap-3"><ReceiptText className="h-5 w-5" aria-hidden="true" />Transfer Details</span>
            <ChevronDown className={`h-5 w-5 transition-transform ${transferOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </Button>

          {transferOpen && <div className="space-y-4 border-t border-border pt-3">
            {txn.txnId.trim() && <div>
              <p className="text-xs text-muted-foreground">App transaction reference</p>
              <div className="mt-1 flex min-w-0 items-center justify-between gap-2">
                <span className="min-w-0 break-all text-sm font-medium">{txn.txnId}</span>
                <Button type="button" variant="ghost" size="icon" aria-label="Copy app transaction reference" onClick={() => void copyValue("App transaction reference", txn.txnId)} className="h-9 w-9 shrink-0 rounded-md text-primary"><Copy className="h-4 w-4" /></Button>
              </div>
            </div>}

            <div>
              <p className="text-xs text-muted-foreground">{txn.type === "received" ? "Received through" : "Debited from"}</p>
              <div className="mt-2 grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3">
                <BankLogo bank={senderBank} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{txn.fromAccountMasked || senderBank?.name || txn.fromBankName || "Bank account"}</p>
                  {txn.fromAccountMasked && <p className="truncate text-xs text-muted-foreground">{senderBank?.name ?? txn.fromBankName ?? "Bank account"}</p>}
                </div>
                <p className="shrink-0 text-right text-sm font-semibold tabular-nums">{formatINR(txn.amount)}</p>
              </div>
            </div>

            {txn.utr.trim() && <div>
              <p className="text-xs text-muted-foreground">Simulated UTR / reference</p>
              <div className="mt-1 flex min-w-0 items-center justify-between gap-2">
                <span className="min-w-0 break-all text-sm">{txn.utr}</span>
                <Button type="button" variant="ghost" size="icon" aria-label="Copy UTR" onClick={() => void copyValue("UTR", txn.utr)} className="h-9 w-9 shrink-0 rounded-md text-primary"><Copy className="h-4 w-4" /></Button>
              </div>
            </div>}
          </div>}

          <div className="mt-4 grid grid-cols-4 gap-2 border-t border-border pt-4">
            <ActionLink label="Send Again" onClick={payAgain} icon={<ArrowRight className="h-5 w-5" />} />
            <ActionLink label="View History" to="/history" icon={<Clock3 className="h-5 w-5" />} />
            <ActionLink label="Split Expense" onClick={() => toast.info("Split Expense is a demo-only preview.")} icon={<Wallet className="h-5 w-5" />} />
            <ActionLink label="Share Receipt" onClick={() => { if (!previewMode) void shareReceipt(txn, { demo: true }); }} icon={<Share2 className="h-5 w-5" />} />
          </div>
        </section>

        {extraSlot && <div className="mx-2 mt-3">{extraSlot}</div>}

        <div className="mx-2 mt-3">
          <Button type="button" variant="outline" onClick={() => toast.info("Support contact is not configured in this demo.")} className="flex h-auto w-full min-w-0 items-center justify-start gap-3 rounded-xl bg-card px-4 py-3 text-sm shadow-sm">
            <HelpCircle className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="min-w-0 flex-1 text-left">
              <span className="block font-medium">{settings.appName || "Application"} Support</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">No support contact configured in this demo.</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Button>
        </div>

        <p className="mx-auto mt-5 max-w-sm px-6 text-center text-xs leading-relaxed text-muted-foreground">
          {settings.appName || "Application"} · Simulated transaction · Not bank confirmed
        </p>
      </main>
    </div>
  );
}

function ActionLink({ label, icon, to, onClick }: {
  label: string;
  icon: ReactNode;
  to?: "/history";
  onClick?: () => void;
}) {
  const content = <>
    <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">{icon}</span>
    <span className="block text-center text-[11px] font-medium leading-tight">{label}</span>
  </>;
  return to ? <Link to={to} className="pure-phone-transition flex min-w-0 flex-col items-center gap-2">{content}</Link> : <Button type="button" variant="ghost" onClick={onClick} className="pure-phone-transition flex h-auto min-w-0 flex-col gap-2 rounded-none px-0 py-0">{content}</Button>;
}