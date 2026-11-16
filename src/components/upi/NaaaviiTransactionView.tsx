import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, CircleAlert, Clock3, Copy, Share2, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { formatINR, maskAccount, setDraft, buildDraftFrom, type Transaction } from "@/lib/upi-store";
import { statusUi } from "@/lib/txn-status";
import { shareReceipt } from "@/lib/receipt-image";

type ViewMode = "details" | "receipt";

export function NaaaviiTransactionView({
  txn,
  mode,
  extraSlot,
  purePhoneStyle = false,
}: {
  txn: Transaction;
  mode: ViewMode;
  extraSlot?: ReactNode;
  purePhoneStyle?: boolean;
}) {
  const nav = useNavigate();
  const senderBank = useBankRecord(txn.fromBankId);
  const receiverBank = useBankRecord(txn.bankId);
  const status = statusUi(txn.status);
  const dt = new Date(txn.createdAt);
  const dateTime = `${dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })} · ${dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}`;
  const reference = txn.accountNumber ? maskAccount(txn.accountNumber) : maskUpi(txn.upiId);
  const isSuccess = txn.status === "success";
  const statusClass = isSuccess
    ? "bg-success-surface text-success"
    : txn.status === "failed"
      ? "bg-destructive/10 text-destructive"
      : "bg-warning-surface text-warning";
  const StatusIcon = isSuccess ? Check : txn.status === "failed" ? CircleAlert : Clock3;

  const payAgain = () => {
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
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`);
    }
  };

  return (
    <div className={`min-h-[100dvh] w-full bg-background text-foreground ${purePhoneStyle ? "pure-phone-page" : "naaavii-page"}`}>
      <div className={`${purePhoneStyle ? "pure-phone-page" : ""} mx-auto w-full max-w-2xl px-4 pb-28 sm:px-6`}>
        <header className={`flex items-center justify-between gap-3 border-b border-border py-4 ${purePhoneStyle && txn.status === "success" ? "-mx-4 border-0 bg-success px-4 text-success-foreground sm:-mx-6 sm:px-6" : ""}`}>
          <Link
            to={mode === "details" ? "/history" : "/"}
            className="naaavii-transition inline-flex h-10 w-10 items-center justify-center rounded-full text-foreground hover:bg-muted"
            aria-label={mode === "details" ? "Back to transaction history" : "Back to home"}
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold">
              {mode === "receipt"
                ? isSuccess ? "Payment successful" : status.title
                : purePhoneStyle ? status.title : "Transaction details"}
            </h1>
            <p className={`mt-0.5 text-xs ${purePhoneStyle && txn.status === "success" ? "text-success-foreground/80" : "text-muted-foreground"}`}>{dateTime}</p>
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
                <p className="break-words text-sm text-muted-foreground">{receiverBank?.name ?? txn.bankName ?? (txn.upiId ? "UPI recipient" : "Recipient")}</p>
              </div>
              <p className="shrink-0 text-right text-xl font-bold tabular-nums">{formatINR(txn.amount)}</p>
            </div>
            {txn.note && <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">{txn.note}</p>}
          </section>

          <section className="rounded-[var(--radius-card)] border border-border bg-card p-5 shadow-card">
            <h2 className="text-sm font-bold">Payment information</h2>
            <div className="mt-3 divide-y divide-border">
              <DetailRow label="Payment method" value={txn.upiId ? "UPI" : "Bank account"} />
              {txn.txnId.trim() && <DetailRow label="Transaction ID" value={txn.txnId} copy={() => void copy("Transaction ID", txn.txnId)} />}
              {txn.utr.trim() && <DetailRow label="UTR / reference number" value={txn.utr} copy={() => void copy("Reference number", txn.utr)} />}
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
            {purePhoneStyle ? "DEMO / SIMULATED · No actual bank or UPI transfer was made." : "This is a simulated demo transaction. No actual bank or UPI transfer was made."}
          </p>

          {extraSlot}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button onClick={payAgain} className="h-11 rounded-[var(--radius-button)]">
              {purePhoneStyle ? "Send Again" : "Pay again"} <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={() => void shareReceipt(txn, { demo: true })} className="h-11 rounded-[var(--radius-button)]">
              {purePhoneStyle ? "Share Receipt" : "Share Demo Receipt"} <Share2 className="h-4 w-4" />
            </Button>
          </div>

          {purePhoneStyle && mode === "details" && <Link to="/history" className="block text-center text-sm font-semibold text-primary underline-offset-4 hover:underline">View History</Link>}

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

function maskUpi(upiId?: string) {
  if (!upiId) return "";
  const [name, domain] = upiId.split("@");
  if (!domain) return "••••";
  return `${name.slice(0, 2)}•••@${domain}`;
}