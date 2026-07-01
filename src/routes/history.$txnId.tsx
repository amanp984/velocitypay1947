import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { ArrowUpRight, Copy, HelpCircle, Share2 } from "lucide-react";
import {
  buildDraftFrom,
  formatINR,
  maskAccount,
  setDraft,
  useTransactions,
} from "@/lib/upi-store";
import { getBank, getBankByName } from "@/lib/banks";
import { BankLogo } from "@/components/upi/BankLogo";
import { shareReceipt } from "@/lib/receipt-image";
import { rupeesInWords } from "@/lib/amount-in-words";
import { toast } from "sonner";


export const Route = createFileRoute("/history/$txnId")({
  head: () => ({ meta: [{ title: "Transaction Details — FreedomPay" }] }),
  component: Details,
});

function Details() {
  const { txnId } = useParams({ from: "/history/$txnId" });
  const nav = useNavigate();
  const txn = useTransactions().find((t) => t.id === txnId);

  if (!txn) {
    return (
      <div className="min-h-screen w-full bg-muted/40 flex justify-center">
        <div className="max-w-md w-full bg-background p-6 text-sm">Transaction not found.</div>
      </div>
    );
  }

  const fromBank = txn.fromBankId ? getBank(txn.fromBankId) : undefined;
  const toBank = getBankByName(txn.bankName);
  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  const date = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;

  const copy = (label: string, val: string) => {
    navigator.clipboard.writeText(val);
    toast.success(`${label} copied`);
  };

  const payAgain = () => {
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

  return (
    <div className="min-h-screen w-full bg-muted/40 flex justify-center">
      <div className="relative w-full max-w-md min-h-screen bg-background pb-28">
        {/* Header */}
        <div className="px-5 pt-5 pb-6" style={{ backgroundColor: "#dff1e6" }}>
          <div className="flex items-center justify-between">
            <Link to="/history" className="h-10 w-10 -ml-2 grid place-items-center rounded-full hover:bg-foreground/5">←</Link>
            <button className="h-10 w-10 grid place-items-center rounded-full hover:bg-foreground/5">
              <HelpCircle className="h-5 w-5" />
            </button>
          </div>
          <div className="mt-2">
            <div className="text-sm text-foreground/80">
              {txn.status === "success" ? "Successfully paid" : txn.status === "failed" ? "Payment failed" : "Processing"}
            </div>
            <div className="mt-2 flex items-center gap-3">
              <h1 className="text-5xl font-bold tracking-tight">{formatINR(txn.amount)}</h1>
              <span className="h-7 w-7 rounded-full bg-white grid place-items-center" style={{ color: "#1f6e57" }}>
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {time}, {date}
            </div>
          </div>
          <div className="mt-4 inline-flex bg-white rounded-2xl px-4 py-2.5 text-sm font-medium shadow-sm">
            Pay To {txn.beneficiaryName}
          </div>
        </div>

        {/* TO / FROM card */}
        <div className="mx-4 mt-4 rounded-3xl border border-border bg-card p-5">
          <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">TO</div>
          <div className="mt-2 flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="font-bold truncate">{txn.beneficiaryName}</div>
              <div className="text-xs text-muted-foreground truncate">
                {txn.upiId ?? (txn.accountNumber ? `${txn.bankName} • ${maskAccount(txn.accountNumber)}` : txn.bankName)}
              </div>
            </div>
            <button onClick={payAgain} className="text-sm font-semibold underline" style={{ color: "#1f6e57" }}>
              Pay again
            </button>
          </div>

          <div className="my-4 border-t border-border" />

          <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">FROM</div>
          <div className="mt-2 flex items-center gap-2">
            {fromBank ? (
              <BankLogo bank={fromBank} size="sm" />
            ) : (
              <span className="h-5 w-7 rounded grid place-items-center text-[9px] text-white bg-bank">●</span>
            )}
            <span className="uppercase text-sm font-medium">
              {txn.fromBankName ?? "BANK"} {txn.fromAccountMasked ?? ""}
            </span>
          </div>
          <Link to="/balance" className="mt-3 inline-block text-sm font-semibold underline" style={{ color: "#1f6e57" }}>
            View balance
          </Link>
        </div>

        {/* IDs */}
        <div className="mx-4 mt-4 rounded-3xl border border-border bg-card p-5 grid grid-cols-2 gap-4">
          <CopyField label="UPI Txn ID" value={txn.txnId} onCopy={() => copy("Transaction ID", txn.txnId)} />
          <CopyField label="UTR" value={txn.utr} onCopy={() => copy("UTR", txn.utr)} />
        </div>

        <div className="mx-4 mt-4 rounded-3xl border border-border bg-card p-5 space-y-3">
          <DetailRow label="Receiver Name" value={txn.beneficiaryName} />
          <DetailRow label="Receiver Bank" value={txn.bankName || "UPI"} />
          <DetailRow label="Receiver Account" value={txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : "UPI")} />
          <DetailRow label="Sender Bank" value={txn.fromBankName ?? "Bank"} />
          <DetailRow label="Sender Account" value={txn.fromAccountMasked ?? ""} />
          <DetailRow label="Amount" value={formatINR(txn.amount)} />
          <DetailRow label="Amount in Words" value={rupeesInWords(txn.amount)} />
          <DetailRow label="Date" value={dt.toLocaleDateString("en-IN")} />
          <DetailRow label="Time" value={time} />
          <DetailRow label="Status" value={txn.status.toUpperCase()} />
          <DetailRow label="Payment Mode" value="UPI" />
        </div>

        <div className="mt-6 px-5 text-center text-xs text-muted-foreground">
          {toBank?.name ? `${toBank.name} • ` : ""}Powered by UPI
        </div>

        {/* Bottom actions */}
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-background border-t border-border px-5 py-4 flex gap-3">
          <button
            onClick={() => toast.info("Complaint flow coming soon")}
            className="flex-1 rounded-2xl border font-semibold py-3.5"
            style={{ borderColor: "#1f6e57", color: "#1f6e57" }}
          >
            Raise complaint
          </button>
          <button
            onClick={() => shareReceipt(txn)}
            className="flex-1 rounded-2xl text-white font-semibold py-3.5 inline-flex items-center justify-center gap-2"
            style={{ backgroundColor: "#1f6e57" }}
          >
            Share <Share2 className="h-4 w-4" />
          </button>

        </div>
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
