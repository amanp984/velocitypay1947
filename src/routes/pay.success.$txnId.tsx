import { createFileRoute, Link, notFound, useParams } from "@tanstack/react-router";
import { Check, Share2 } from "lucide-react";
import { MobileShell } from "@/components/upi/MobileShell";
import { clearDraft, formatINR, getTransaction, maskAccount } from "@/lib/upi-store";
import { getBankByName } from "@/lib/banks";
import { useEffect } from "react";

export const Route = createFileRoute("/pay/success/$txnId")({
  head: () => ({ meta: [{ title: "Payment Successful — PayFlow" }] }),
  component: Success,
  notFoundComponent: () => (
    <MobileShell>
      <div className="p-6">Transaction not found.</div>
    </MobileShell>
  ),
  loader: ({ params }) => {
    // can't read localStorage on server; defer check to component
    return { id: params.txnId };
  },
});

function Success() {
  const { txnId } = useParams({ from: "/pay/success/$txnId" });
  const txn = typeof window !== "undefined" ? getTransaction(txnId) : undefined;

  useEffect(() => {
    clearDraft();
  }, []);

  if (!txn) {
    return (
      <MobileShell>
        <div className="p-6 text-sm">Loading…</div>
      </MobileShell>
    );
  }

  const bank = getBankByName(txn.bankName);
  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });

  return (
    <div className="min-h-screen w-full bg-muted/40 flex justify-center">
      <div className="relative w-full max-w-md min-h-screen bg-background pb-32">
        {/* Top hero */}
        <div className="bg-success-surface px-5 pt-5 pb-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="h-10 w-10 -ml-2 grid place-items-center rounded-full hover:bg-foreground/5">
              ←
            </Link>
            <button className="h-10 w-10 grid place-items-center rounded-full hover:bg-foreground/5">?</button>
          </div>
          <div className="mt-2">
            <div className="text-sm text-foreground/80">Successfully paid</div>
            <div className="mt-2 flex items-center gap-3">
              <h1 className="text-5xl font-bold tracking-tight">{formatINR(txn.amount)}</h1>
              <span className="h-7 w-7 rounded-full bg-background grid place-items-center text-success">
                <Check className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {time}, {date}
            </div>
          </div>
        </div>

        {/* To / From card */}
        <div className="mx-4 -mt-4 rounded-3xl border border-border bg-card shadow-card p-5">
          <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">TO</div>
          <div className="mt-1 font-bold uppercase">{txn.beneficiaryName}</div>
          <div className="mt-1 text-sm flex items-center gap-2">
            {bank && (
              <span className="h-5 w-5 rounded grid place-items-center text-[9px] text-white" style={{ backgroundColor: bank.color }}>
                {bank.short.slice(0, 3)}
              </span>
            )}
            <span className="uppercase">{txn.bankName}{txn.accountNumber ? ` ${maskAccount(txn.accountNumber)}` : ""}</span>
          </div>
          {txn.upiId && <div className="mt-1 text-xs text-muted-foreground">{txn.upiId}</div>}

          <div className="my-4 border-t border-border" />

          <div className="text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">FROM</div>
          <div className="mt-1 font-semibold uppercase">Federal Bank xx9460</div>
          <div className="mt-2 text-sm font-semibold text-success underline">View balance</div>
        </div>

        {/* IDs */}
        <div className="mx-4 mt-4 rounded-3xl border border-border bg-card shadow-card p-5 grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs text-muted-foreground">UPI Txn ID</div>
            <div className="mt-1 text-lg font-medium tracking-wide">{txn.txnId}</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground">UTR</div>
            <div className="mt-1 text-lg font-medium tracking-wide">{txn.utr}</div>
          </div>
        </div>

        <div className="mt-8 px-5 text-center text-xs text-muted-foreground">
          Powered by UPI • HDFC Bank
        </div>

        {/* Bottom actions */}
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-background border-t border-border px-5 py-4 flex gap-3">
          <Link
            to="/history"
            className="flex-1 rounded-2xl border border-success text-success font-semibold py-3.5 text-center"
          >
            View Details
          </Link>
          <Link
            to="/"
            className="flex-1 rounded-2xl bg-success text-success-foreground font-semibold py-3.5 text-center inline-flex items-center justify-center gap-2"
          >
            <Share2 className="h-4 w-4" /> Share
          </Link>
        </div>
      </div>
    </div>
  );
}
