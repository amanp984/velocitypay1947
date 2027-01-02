/**
 * Non-success payment result screen (Failed / Pending / Processing).
 *
 * Deliberately a different visual treatment from the success receipt so a
 * failed or in-flight payment can never be mistaken for a completed one.
 * Presentation only — it renders whatever status the transaction record
 * already carries.
 */
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AlertTriangle, Clock, Loader2, RotateCcw, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildDraftFrom, formatINR, maskAccount, setDraft, type Transaction } from "@/lib/upi-store";
import { statusUi, txnMode } from "@/lib/txn-status";
import { useAppSettings } from "@/lib/app-settings";
import { AppBrandingLockup } from "@/components/upi/AppBranding";

function Glyph({ status, color }: { status: string; color: string }) {
  const s = { height: 40, width: 40, color };
  if (status === "pending") return <Clock style={s} strokeWidth={2.5} />;
  if (status === "processing") return <Loader2 style={s} strokeWidth={2.5} className="animate-spin" />;
  return <AlertTriangle style={s} strokeWidth={2.5} />;
}

export function PaymentResultScreen({
  txn,
  previewMode = false,
}: {
  txn: Transaction;
  previewMode?: boolean;
}) {
  const nav = useNavigate();
  const [retryStarted, setRetryStarted] = useState(false);
  const settings = useAppSettings();
  const ui = statusUi(txn.status);
  const dt = new Date(txn.createdAt);
  const dateTime = `${dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, ${dt.toLocaleTimeString(
    "en-IN",
    { hour: "numeric", minute: "2-digit", hour12: true },
  )}`;
  const receiver = txn.upiId ?? (txn.accountNumber ? `${txn.bankName} • ${maskAccount(txn.accountNumber)}` : txn.bankName);
  const showUtr = !!txn.utr;

  return (
    <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} min-h-[100dvh] w-full flex justify-center bg-background`}>
      <div className="flex min-h-[100dvh] w-full max-w-md flex-col animate-screen-in">
        {/* Status hero — flat, tinted, no celebratory styling */}
        <div className="payment-result-hero pt-safe" style={{ backgroundColor: ui.tint }}>
          <AppBrandingLockup settings={settings} background={false} className="mx-auto max-w-md" />
          <div className="screen-pad py-8 text-center">
            <div
              className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white"
              style={{ boxShadow: `0 0 0 4px ${ui.color}22` }}
            >
              <Glyph status={txn.status} color={ui.color} />
            </div>
            <h1 className="mt-4 text-xl font-bold" style={{ color: ui.color }}>
              {ui.title}
            </h1>
            <p className="mx-auto mt-2 max-w-[19rem] text-sm text-foreground/70">{ui.message}</p>
            <div className="mt-4 text-3xl font-bold tracking-tight">{formatINR(txn.amount)}</div>
            <div className="mt-1 text-xs text-foreground/60">{dateTime}</div>
          </div>
        </div>

        <div className="screen-pad grid gap-3 py-5">
          <p className="rounded-xl border border-dashed border-border px-3 py-2 text-center text-[10px] font-bold text-muted-foreground">
            TEST TRANSACTION · NOT BANK CONFIRMED · NO REAL BANK OR UPI TRANSFER WAS MADE
          </p>
          <div className="rounded-2xl border border-border bg-card p-4">
            <Row k="To" v={txn.beneficiaryName} bold />
            <Row k={txn.upiId ? "UPI ID" : "Account"} v={receiver} />
            <Row k="From" v={`${txn.fromBankName ?? ""} ${txn.fromAccountMasked ?? ""}`.trim() || "-"} />
            <Row k="Mode" v={txnMode(txn)} />
            {showUtr && <Row k="Simulated UTR / reference" v={txn.utr} />}
            <Row k="App transaction reference" v={txn.txnId} />
            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-sm text-muted-foreground">Status</span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: ui.tint, color: ui.color }}
              >
                {ui.label}
              </span>
            </div>
            <Row k="Remarks" v={txn.note ?? ""} />
          </div>

          {txn.status === "failed" && (
            <section className="rounded-2xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
              <p className="font-semibold text-destructive">Failure reason</p>
              <p className="mt-1 text-foreground/80">{txn.note?.trim() || "This test transaction was marked failed."}</p>
              <p className="mt-2 text-xs text-muted-foreground">Next step: review the saved record in History before trying again.</p>
            </section>
          )}

          {!previewMode && (
            <>
              <Button asChild variant="outline" className="h-auto w-full py-3">
                <Link to="/history/$txnId" params={{ txnId: txn.id }}>View Details</Link>
              </Button>
              <Button asChild variant="outline" className="h-auto w-full py-3">
                <Link to="/history">View History</Link>
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  type="button"
                  variant="outline"
                  disabled={retryStarted}
                  onClick={() => {
                    if (retryStarted) return;
                    setRetryStarted(true);
                    setDraft(buildDraftFrom({
                      recipientName: txn.beneficiaryName || "Recipient",
                      ...(txn.accountNumber ? { accountNumber: txn.accountNumber } : {}),
                      ...(txn.upiId ? { upiId: txn.upiId } : {}),
                      bankId: txn.bankId,
                      bankName: txn.bankName,
                      amount: txn.amount,
                      ...(txn.note !== undefined ? { note: txn.note } : {}),
                    }));
                    nav({ to: "/pay/amount" });
                  }}
                >
                  <RotateCcw className="h-4 w-4" /> {retryStarted ? "Starting…" : "Try Again"}
                </Button>
                <Button asChild className="h-auto py-3" style={{ backgroundColor: ui.color }}>
                  <Link to="/balance">Done</Link>
                </Button>
              </div>
              <Button asChild variant="outline" className="h-auto w-full py-3">
                <a href={`mailto:help@upi.in?subject=${encodeURIComponent(`Payment support · ${txn.txnId}`)}`}>
                  <HelpCircle className="h-4 w-4" /> Contact Support
                </a>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3 py-1.5">
      <span className="text-sm text-muted-foreground">{k}</span>
      <span className={`max-w-[60%] truncate text-right text-sm ${bold ? "font-bold" : "font-medium"}`}>{v}</span>
    </div>
  );
}
