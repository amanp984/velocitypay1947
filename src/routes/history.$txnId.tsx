import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { Check, Copy, Share2 } from "lucide-react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { formatINR, getTransaction, maskAccount } from "@/lib/upi-store";
import { getBankByName } from "@/lib/banks";
import { toast } from "sonner";

export const Route = createFileRoute("/history/$txnId")({
  head: () => ({ meta: [{ title: "Transaction Details — PayFlow" }] }),
  component: Details,
});

function Details() {
  const { txnId } = useParams({ from: "/history/$txnId" });
  const txn = typeof window !== "undefined" ? getTransaction(txnId) : undefined;
  if (!txn) {
    return (
      <MobileShell>
        <TopBar title="Transaction" />
        <div className="px-5 text-sm text-muted-foreground">Transaction not found.</div>
      </MobileShell>
    );
  }
  const bank = getBankByName(txn.bankName);
  const dt = new Date(txn.createdAt);

  const copy = (label: string, val: string) => {
    navigator.clipboard.writeText(val);
    toast.success(`${label} copied`);
  };

  return (
    <div className="min-h-screen w-full bg-muted/40 flex justify-center">
      <div className="relative w-full max-w-md min-h-screen bg-background pb-32">
        <div className="bg-success-surface px-5 pt-5 pb-6">
          <div className="flex items-center justify-between">
            <Link to="/history" className="h-10 w-10 -ml-2 grid place-items-center rounded-full hover:bg-foreground/5">←</Link>
            <button className="h-10 w-10 grid place-items-center rounded-full hover:bg-foreground/5">?</button>
          </div>
          <div className="mt-2 text-sm text-foreground/80">
            {txn.status === "success" ? "Successfully paid" : txn.status === "failed" ? "Payment failed" : "Processing"}
          </div>
          <div className="mt-2 flex items-center gap-3">
            <h1 className="text-5xl font-bold tracking-tight">{formatINR(txn.amount)}</h1>
            <span className="h-7 w-7 rounded-full bg-background grid place-items-center text-success">
              <Check className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            {dt.toLocaleString("en-IN")}
          </div>
        </div>

        <div className="mx-4 -mt-4 rounded-3xl border border-border bg-card shadow-card p-5">
          <Row label="TO" value={txn.beneficiaryName.toUpperCase()} />
          <div className="mt-1 text-sm flex items-center gap-2">
            {bank && (
              <span className="h-5 w-5 rounded grid place-items-center text-[9px] text-white" style={{ backgroundColor: bank.color }}>
                {bank.short.slice(0, 3)}
              </span>
            )}
            <span className="uppercase">
              {txn.bankName}
              {txn.accountNumber ? ` ${maskAccount(txn.accountNumber)}` : ""}
            </span>
          </div>
          <div className="my-4 border-t border-border" />
          <Row label="FROM" value="FEDERAL BANK xx9460" />
        </div>

        <div className="mx-4 mt-4 rounded-3xl border border-border bg-card shadow-card p-5 grid grid-cols-2 gap-4">
          <CopyField label="UPI Txn ID" value={txn.txnId} onCopy={() => copy("Transaction ID", txn.txnId)} />
          <CopyField label="UTR" value={txn.utr} onCopy={() => copy("UTR", txn.utr)} />
        </div>

        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-background border-t border-border px-5 py-4 flex gap-3">
          <button className="flex-1 rounded-2xl border border-success text-success font-semibold py-3.5">
            Raise complaint
          </button>
          <button className="flex-1 rounded-2xl bg-success text-success-foreground font-semibold py-3.5 inline-flex items-center justify-center gap-2">
            <Share2 className="h-4 w-4" /> Share
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">{label}</div>
      <div className="mt-1 font-bold">{value}</div>
    </>
  );
}

function CopyField({ label, value, onCopy }: { label: string; value: string; onCopy: () => void }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <button onClick={onCopy} className="mt-1 inline-flex items-center gap-2 text-lg font-medium tracking-wide">
        {value} <Copy className="h-4 w-4 text-muted-foreground" />
      </button>
    </div>
  );
}
