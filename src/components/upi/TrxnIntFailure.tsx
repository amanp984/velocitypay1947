import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  ChevronDown,
  CircleDashed,
  CircleX,
  Clock,
  Copy,
  HelpCircle,
  Hourglass,
  Loader2,
  Move,
  RefreshCw,
  RotateCw,
  Share2,
  ShieldX,
  Timer,
  X,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { getBank, getBankByName } from "@/lib/banks";
import { formatINR, buildDraftFrom, maskAccount, setDraft, type Transaction } from "@/lib/upi-store";
import { paymentMethodLabel } from "@/lib/upi-recipient";
import { shareReceipt } from "@/lib/receipt-image";
import { statusUi } from "@/lib/txn-status";
import {
  fontFamily,
  SHADOWS,
  type FailedElementKey,
  type FailedPresetKey,
  type FailedTrxnIntPreset,
} from "@/lib/trxn-int";
import type { AppSettings } from "@/lib/app-settings";

const ICONS: Record<string, LucideIcon> = {
  x: X,
  "circle-x": CircleX,
  "alert-triangle": AlertTriangle,
  ban: Ban,
  "shield-x": ShieldX,
  clock: Clock,
  hourglass: Hourglass,
  loader: Loader2,
  "circle-dashed": CircleDashed,
  timer: Timer,
  refresh: RefreshCw,
  rotate: RotateCw,
  activity: Activity,
  check: Check,
};

type Position = { x: number; y: number };
type PositionStart = { clientX: number; clientY: number; x: number; y: number };

function PositionBlock({
  element,
  position,
  editable,
  selected,
  onPositionChange,
  onSelect,
  children,
}: {
  element: FailedElementKey;
  position: Position;
  editable: boolean;
  selected: boolean;
  onPositionChange: (element: FailedElementKey, position: Position) => void;
  onSelect: (element: FailedElementKey) => void;
  children: ReactNode;
}) {
  const start = useRef<PositionStart | null>(null);

  const begin = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    start.current = { clientX: event.clientX, clientY: event.clientY, x: position.x, y: position.y };
    onSelect(element);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const origin = start.current;
    if (!origin) return;
    onPositionChange(element, {
      x: Math.max(-96, Math.min(96, origin.x + event.clientX - origin.clientX)),
      y: Math.max(-96, Math.min(96, origin.y + event.clientY - origin.clientY)),
    });
  };

  return (
    <div
      data-failed-element={element}
      onClick={() => { if (editable) onSelect(element); }}
      className={editable && selected ? "relative rounded-md outline outline-1 outline-dashed outline-primary" : "relative"}
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
    >
      {children}
      {editable && selected && (
        <button
          type="button"
          aria-label={`Move ${element}`}
          title={`Drag to move ${element}`}
          onPointerDown={begin}
          onPointerMove={move}
          onPointerUp={() => { start.current = null; }}
          onPointerCancel={() => { start.current = null; }}
          className="absolute right-0 top-0 z-20 grid h-7 w-7 touch-none place-items-center rounded-md border border-primary bg-background text-primary shadow-sm"
        >
          <Move className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function FactRow({ label, value, style }: { label: string; value: string; style: FailedTrxnIntPreset["style"] }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 border-b border-border/60 py-2 last:border-0">
      <span className="shrink-0" style={{ color: style.mutedColor }}>{label}</span>
      <span className="min-w-0 break-words text-right font-semibold" style={{ color: style.textColor }}>{value || "—"}</span>
    </div>
  );
}

export function TrxnIntFailure({
  txn,
  settings,
  presetKey,
  displayTitle,
  supportTitle,
  supportDescription,
  previewMode = false,
  editable = false,
  selectedElement,
  onPositionChange,
  onSelectElement,
}: {
  txn: Transaction;
  settings: AppSettings;
  presetKey?: FailedPresetKey;
  displayTitle?: string | undefined;
  supportTitle?: string | undefined;
  supportDescription?: string | undefined;
  previewMode?: boolean;
  editable?: boolean;
  selectedElement?: FailedElementKey;
  onPositionChange?: (element: FailedElementKey, position: Position) => void;
  onSelectElement?: (element: FailedElementKey) => void;
}) {
  const nav = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const [retryStarted, setRetryStarted] = useState(false);
  const config = settings.trxnInt;
  const key = presetKey ?? config.activeFailed;
  const preset = config.failedPresets[key] ?? config.failedPresets.failed1;
  const { style, visibility, positions, layout } = preset;
  const status = statusUi(txn.status);
  const failed = txn.status === "failed";
  const incomplete = txn.status === "incomplete";
  const actualStatusLabel = failed ? "Failed" : incomplete ? "Incomplete Transaction" : status.label;
  const statusLabel = failed ? displayTitle?.trim() || actualStatusLabel : actualStatusLabel;
  const statusMessage = status.message;
  const statusColorClass = failed ? "text-destructive" : "text-warning";
  const statusBgClass = failed ? "bg-destructive/10" : "bg-warning/10";
  const statusIconShell = style.iconStyle === "solid"
    ? failed ? "bg-destructive text-destructive-foreground" : "bg-warning text-foreground"
    : style.iconStyle === "outline"
      ? `border ${statusColorClass}`
      : statusBgClass;
  const statusIconText = style.iconStyle === "solid" ? "" : statusColorClass;
  const statusIcon = failed ? ICONS[style.failedIcon] ?? CircleX : txn.status === "processing" ? Loader2 : Clock;
  const StatusIcon = statusIcon;
  const date = new Date(txn.createdAt);
  const dateTime = `${date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, ${date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}`;
  const receiverBank = useBankRecord(txn.bankId) ?? getBank(txn.bankId) ?? getBankByName(txn.bankName);
  const senderBank = useBankRecord(txn.fromBankId) ?? getBank(txn.fromBankId) ?? getBankByName(txn.fromBankName);
  const receiverAccount = txn.accountNumber ? maskAccount(txn.accountNumber) : txn.upiId ?? "—";
  const reason = txn.note?.trim() ?? "";
  const bodyFont = fontFamily(style.titleFont);

  const moveElement = (element: FailedElementKey, position: Position) => onPositionChange?.(element, position);
  const selectElement = (element: FailedElementKey) => onSelectElement?.(element);
  const place = (element: FailedElementKey, children: ReactNode) => (
    <PositionBlock
      key={element}
      element={element}
      position={positions[element]}
      editable={editable}
      selected={selectedElement === element}
      onPositionChange={moveElement}
      onSelect={selectElement}
    >
      {children}
    </PositionBlock>
  );

  const cardStyle = {
    backgroundColor: style.cardBg,
    borderRadius: style.radius,
    padding: style.padding,
    boxShadow: SHADOWS[style.shadow],
  };

  const statusBlock = place("status", (
    <section className={`flex items-start gap-3 ${statusBgClass} p-4`} style={{ borderRadius: style.radius }}>
      <span className={`mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full ${statusIconShell}`}>
        <StatusIcon className={`h-6 w-6 ${statusIconText} ${txn.status === "processing" ? "animate-spin motion-reduce:animate-none" : ""}`} />
      </span>
      <div className="min-w-0">
        <h1 className={`font-bold ${statusColorClass}`} style={{ fontSize: style.titleSize }}>{statusLabel}</h1>
        <p className="mt-1 text-sm" style={{ color: style.mutedColor }}>{statusMessage}</p>
        <p className="mt-1 text-[10px] font-medium text-muted-foreground">Simulated transaction · Not bank-confirmed</p>
        {failed && <p className="mt-1 text-xs font-medium" style={{ color: style.mutedColor }}>Next step: review History before trying again.</p>}
      </div>
    </section>
  ));

  const amountBlock = place("amount", (
    <div className="text-center" style={{ color: style.accent, fontSize: style.amountSize, fontFamily: fontFamily(style.amountFont), fontWeight: 700 }}>
      {formatINR(txn.amount)}
      {visibility.dateTime && <div className="mt-1 text-xs font-normal" style={{ color: style.mutedColor }}>{dateTime}</div>}
    </div>
  ));

  const recipientBlock = place("recipient", (visibility.recipientName || visibility.recipientBank || visibility.recipientAccount) ? (
    <section className="flex min-w-0 items-center gap-3" style={cardStyle}>
      {visibility.recipientBank && <BankLogo bank={receiverBank} size="md" />}
      <div className="min-w-0 flex-1">
        {visibility.recipientName && <div className="truncate font-bold" style={{ color: style.textColor, fontSize: style.titleSize }}>{txn.beneficiaryName || "Recipient"}</div>}
        {visibility.recipientBank && <div className="truncate text-sm" style={{ color: style.mutedColor }}>{txn.bankName || "UPI"}</div>}
        {visibility.recipientAccount && <div className="break-all text-xs" style={{ color: style.mutedColor }}>{receiverAccount}</div>}
      </div>
    </section>
  ) : null);

  const senderBlock = place("sender", (visibility.senderBank || visibility.senderAccount) ? (
    <section className="flex min-w-0 items-center gap-3" style={cardStyle}>
      {visibility.senderBank && <BankLogo bank={senderBank} size="md" />}
      <div className="min-w-0 flex-1">
        {visibility.senderBank && <div className="font-semibold" style={{ color: style.textColor }}>{txn.fromBankName || senderBank?.name || "Bank"}</div>}
        {visibility.senderAccount && <div className="text-sm" style={{ color: style.mutedColor }}>{txn.fromAccountMasked || "Account"}</div>}
        <div className="mt-1 text-[10px] font-semibold uppercase" style={{ color: style.mutedColor }}>Debited from</div>
      </div>
    </section>
  ) : null);

  const referenceBlock = place("reference", (visibility.transactionId || visibility.reference || visibility.paymentMethod) ? (
    <section style={cardStyle}>
      {visibility.transactionId && <FactRow label="App transaction reference" value={txn.txnId} style={style} />}
      {visibility.reference && <FactRow label="Simulated UTR / Reference" value={txn.utr || "Not available"} style={style} />}
      {visibility.paymentMethod && <FactRow label="Payment method" value={paymentMethodLabel(txn.paymentMethod, txn.upiId)} style={style} />}
    </section>
  ) : null);

  const detailsBlock = place("details", visibility.moreDetails ? (
    <section className="overflow-hidden border border-border/70" style={{ ...cardStyle, padding: 0 }}>
      <button
        type="button"
        aria-expanded={moreOpen}
        onClick={() => setMoreOpen((open) => !open)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left font-semibold"
        style={{ color: style.textColor }}
      >
        <span>More Details</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${moreOpen ? "rotate-180" : ""}`} style={{ color: style.accent }} />
      </button>
      {moreOpen && (
        <div className="border-t border-border/70 px-4 py-2 text-xs" style={{ fontFamily: bodyFont }}>
          {visibility.status && <FactRow label="Transaction status" value={actualStatusLabel} style={style} />}
          {visibility.reason && <FactRow label="Failure reason" value={reason || statusMessage} style={style} />}
          {visibility.remarks && <FactRow label="Failure remark" value={reason || "No additional remark provided"} style={style} />}
          {visibility.dateTime && <FactRow label="Date and time" value={dateTime} style={style} />}
        </div>
      )}
    </section>
  ) : null);

  const timeline = layout === "timeline" ? (
    <section className="grid gap-3" style={cardStyle} aria-label="Transaction timeline">
      {[
        { label: "Transaction initiated", state: "done" },
        { label: txn.status === "failed" ? "Payment failed" : txn.status === "incomplete" ? "Transaction not completed" : "Payment processing", state: txn.status === "failed" || txn.status === "incomplete" ? "current" : "done" },
        { label: txn.status === "failed" ? "Transfer not completed" : "Awaiting completion", state: txn.status === "failed" || txn.status === "incomplete" ? "waiting" : "current" },
      ].map((step, index) => (
        <div key={`${step.label}-${index}`} className="flex items-center gap-3 text-sm">
          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${step.state === "done" ? "bg-success/10 text-success" : step.state === "current" ? `${statusBgClass} ${statusColorClass}` : "bg-muted text-muted-foreground"}`}>
            {step.state === "done" ? <Check className="h-4 w-4" /> : step.state === "current" ? <StatusIcon className="h-4 w-4" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
          </span>
          <span style={{ color: style.textColor }}>{step.label}</span>
        </div>
      ))}
    </section>
  ) : null;

  const bankResponse = layout === "bank-response" ? (
    <section className={`flex items-start gap-3 border ${failed ? "border-destructive/20 bg-destructive/5" : "border-warning/30 bg-warning/5"}`} style={{ ...cardStyle, borderRadius: style.radius }}>
      <HelpCircle className={`h-5 w-5 shrink-0 ${statusColorClass}`} />
      <div className="min-w-0">
        <div className="font-semibold" style={{ color: style.textColor }}>{txn.bankName || "Bank response"}</div>
        <p className="mt-1 text-sm" style={{ color: style.mutedColor }}>{reason || statusMessage}</p>
      </div>
    </section>
  ) : null;

  const actionsBlock = place("actions", (
    <div className="grid grid-cols-2 gap-2">
      {visibility.retry && (
        <Button
          type="button"
          variant="default"
          disabled={previewMode || retryStarted}
          onClick={() => {
            if (previewMode || retryStarted) return;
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
          <RefreshCw className="h-4 w-4" /> {retryStarted ? "Starting…" : "Try Again"}
        </Button>
      )}
      {visibility.viewHistory && <Button type="button" variant="outline" disabled={previewMode} onClick={() => !previewMode && nav({ to: "/history" })}>View History</Button>}
      {visibility.viewDetails && <Button asChild variant="outline" className="min-w-0">
        <Link to="/history/$txnId" params={{ txnId: txn.id }} onClick={(event) => { if (previewMode) event.preventDefault(); }}>
          View Details
        </Link>
      </Button>}
      {visibility.support && !supportDescription && <Button asChild variant="outline" className="min-w-0">
        <a href={`mailto:help@upi.in?subject=${encodeURIComponent(`Payment support · ${txn.txnId}`)}`} onClick={(event) => { if (previewMode) event.preventDefault(); }}>
          <HelpCircle className="h-4 w-4" /> Contact Support
        </a>
      </Button>}
      {!previewMode && <Button type="button" variant="ghost" className="col-span-2" onClick={() => void shareReceipt(txn)}>
        <Share2 className="h-4 w-4" /> Share receipt
      </Button>}
    </div>
  ));

  const header = (
    <header className="header-gap" style={{ background: style.headerBg, padding: `${style.padding}px ${style.margin}px` }}>
      <div className="mb-3 flex items-center justify-between">
        <Link to="/history" aria-label="Back to History" className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border/50" onClick={(event) => { if (previewMode) event.preventDefault(); }}>
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <AppBrandingLockup settings={settings} background={false} foregroundColor={style.textColor} />
        <span className="w-9" />
      </div>
    </header>
  );

  const failureFields = (
    <div className="grid gap-3" style={{ gap: style.spacing }}>
      {recipientBlock}
      {senderBlock}
      {referenceBlock}
      {detailsBlock}
      {bankResponse}
      {visibility.reason && reason && layout !== "bank-response" && (
        <section className={`border-l-4 ${failed ? "border-destructive bg-destructive/5" : "border-warning bg-warning/5"}`} style={{ ...cardStyle, borderRadius: style.radius }}>
          <div className={`text-xs font-semibold uppercase ${statusColorClass}`}>Failure reason</div>
          <p className="mt-1 text-sm" style={{ color: style.textColor }}>{reason}</p>
        </section>
      )}
    </div>
  );

  const supportBlock = visibility.support && supportDescription !== undefined ? (
    <section className="grid gap-2 rounded-md border border-border bg-card p-4" style={cardStyle}>
      <div className="flex items-start gap-3">
        <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold" style={{ color: style.textColor }}>{supportTitle?.trim() || "Contact Support"}</h2>
          <p className="mt-1 break-words text-xs" style={{ color: style.mutedColor }}>{supportDescription}</p>
          <Link to="/alerts" onClick={(event) => { if (previewMode) event.preventDefault(); }} className="mt-3 inline-flex min-h-9 items-center text-sm font-semibold text-primary">Contact Support</Link>
        </div>
      </div>
    </section>
  ) : null;

  let content: ReactNode;
  if (layout === "timeline") {
    content = <>{statusBlock}{amountBlock}{timeline}{failureFields}{actionsBlock}</>;
  } else if (layout === "receipt") {
    content = <>
      <section className={`grid gap-3 border-t-4 ${failed ? "border-destructive" : "border-warning"}`} style={cardStyle}>
        <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: style.mutedColor }}>Transaction receipt</div>
        {statusBlock}
        {amountBlock}
      </section>
      <div className="text-xs font-bold uppercase tracking-wide" style={{ color: style.mutedColor }}>Transfer details</div>
      {failureFields}
      {actionsBlock}
    </>;
  } else if (layout === "incomplete") {
    content = <>{statusBlock}{amountBlock}<section className="border border-warning/30 bg-warning/5 p-4 text-sm text-warning" style={{ borderRadius: style.radius }}>{incomplete ? "Transaction not completed. Check the details before making a new attempt." : statusMessage}</section>{failureFields}{actionsBlock}</>;
  } else if (layout === "bank-response") {
    content = <>{statusBlock}{amountBlock}{bankResponse}{recipientBlock}{senderBlock}{referenceBlock}{detailsBlock}{actionsBlock}</>;
  } else if (layout === "compact") {
    content = <>{place("status", <section className="flex items-center gap-3" style={cardStyle}><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${statusIconShell}`}><StatusIcon className={`h-5 w-5 ${statusIconText}`} /></span><div className="min-w-0 flex-1"><div className={`font-bold ${statusColorClass}`}>{statusLabel}</div><div className="text-xs" style={{ color: style.mutedColor }}>{statusMessage}</div><div className="text-[10px]" style={{ color: style.mutedColor }}>Simulated transaction · Not bank-confirmed</div></div><div className="shrink-0 font-bold tabular-nums" style={{ color: style.accent }}>{formatINR(txn.amount)}</div></section>)}{visibility.dateTime && <div className="text-center text-xs" style={{ color: style.mutedColor }}>{dateTime}</div>}{failureFields}{actionsBlock}</>;
  } else {
    content = <>{statusBlock}{amountBlock}{failureFields}{actionsBlock}</>;
  }

  return (
    <main className={`app-screen trxn-int-failure ${previewMode ? "app-screen-preview" : "min-h-[100dvh]"} flex w-full justify-center`} style={{ background: style.bg, color: style.textColor, fontSize: style.bodySize }}>
      <div className={`w-full max-w-md ${previewMode ? "pb-6" : "pb-8"}`} style={{ fontFamily: bodyFont }}>
        {header}
        <div className="grid px-4 py-4" style={{ gap: style.spacing }}>
          {content}
          {supportBlock}
          <p className="text-center text-[10px]" style={{ color: style.mutedColor }}>Simulated transaction · Not bank-confirmed</p>
        </div>
      </div>
    </main>
  );
}