import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Ban,
  BadgeCheck,
  Check,
  ChevronDown,
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock,
  Copy,
  HelpCircle,
  Hourglass,
  Loader2,
  PartyPopper,
  Receipt,
  RefreshCw,
  RotateCw,
  Share2,
  ShieldCheck,
  ShieldX,
  Split,
  Timer,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatINR, maskAccount, type Transaction } from "@/lib/upi-store";
import { paymentMethodLabel } from "@/lib/upi-recipient";
import { getBank, getBankByName } from "@/lib/banks";
import { BankLogo } from "@/components/upi/BankLogo";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { rupeesInWords } from "@/lib/amount-in-words";
import { shareReceipt } from "@/lib/receipt-image";
import { statusMeta } from "@/lib/screen-config";
import { statusUi } from "@/lib/txn-status";
import type { AppSettings } from "@/lib/app-settings";
import { normalizeSizeLayout, scaleStyle, screenScale, useScreenScale } from "@/lib/size-layout";
import { TrxnIntFailure } from "@/components/upi/TrxnIntFailure";
import {
  fontFamily,
  SHADOWS,
  type TrxnIntPreset,
  type TrxnIntStyle,
  type TrxnIntVisibilityKey,
} from "@/lib/trxn-int";

const ICONS: Record<string, typeof Check> = {
  check: Check,
  "circle-check": CircleCheck,
  "badge-check": BadgeCheck,
  "shield-check": ShieldCheck,
  party: PartyPopper,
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
  "arrow-lr": ArrowLeftRight,
};

function StatusIcon({
  status,
  style,
  size = 28,
  tone,
  onTone,
}: {
  status: Transaction["status"];
  style: TrxnIntStyle;
  size?: number;
  tone?: string;
  onTone?: string;
}) {
  const name =
    status === "success"
      ? style.successIcon
      : status === "failed"
        ? style.failedIcon
        : status === "pending"
          ? style.pendingIcon
          : style.processingIcon;
  const Icon = ICONS[name] ?? CircleCheck;
  const color = tone ?? (status === "failed" ? "#e03131" : status === "success" ? style.accent : "#f59f00");
  const box = size * 1.85;
  if (style.iconStyle === "outline") {
    return (
      <span
        className="grid place-items-center rounded-full"
        style={{ width: box, height: box, border: `2px solid ${color}`, color }}
      >
        <Icon style={{ width: size, height: size }} />
      </span>
    );
  }
  if (style.iconStyle === "solid") {
    return (
      <span
        className="grid place-items-center rounded-full"
        style={{ width: box, height: box, background: color, color: onTone ?? "#fff" }}
      >
        <Icon style={{ width: size, height: size }} />
      </span>
    );
  }
  return (
    <span
      className="grid place-items-center rounded-full"
      style={{ width: box, height: box, background: `${color}1f`, color }}
    >
      <Icon style={{ width: size, height: size }} />
    </span>
  );
}

function useCopier(previewMode: boolean) {
  return (label: string, value: string) => {
    if (previewMode) return;
    void navigator.clipboard?.writeText(value);
    toast.success(`${label} copied`);
  };
}

type Ctx = {
  txn: Transaction;
  settings: AppSettings;
  preset: TrxnIntPreset;
  st: TrxnIntStyle;
  show: (k: TrxnIntVisibilityKey) => boolean;
  previewMode: boolean;
  copy: (label: string, value: string) => void;
  date: string;
  time: string;
  fromBank: ReturnType<typeof getBank>;
  toBank: ReturnType<typeof getBankByName>;
  mode: string;
  onHome: () => void;
  onShare: () => void;
};

/**
 * Renders the Transaction Details / Receipt screen using the active TRXN INT
 * preset. Presentation only — transaction data is untouched.
 */
export function TrxnIntReceipt({
  txn,
  settings,
  presetKey,
  previewMode = false,
  extraSlot,
}: {
  txn: Transaction;
  settings: AppSettings;
  presetKey?: string;
  previewMode?: boolean;
  extraSlot?: ReactNode;
}) {
  const nav = useNavigate();
  const cfg = settings.trxnInt;
  const key = (presetKey ?? cfg.active) as keyof typeof cfg.presets;
  const preset = cfg.presets[key] ?? cfg.presets.int1;
  const sl = normalizeSizeLayout(settings.sizeLayout);
  useScreenScale(sl, "receipt", !previewMode);
  const st = scaleStyle(preset.style, screenScale(sl, "receipt"));
  const copy = useCopier(previewMode);

  const dt = new Date(txn.createdAt);
  const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

  const ctx: Ctx = {
    txn,
    settings,
    preset,
    st,
    show: (k) => preset.visibility[k] !== false,
    previewMode,
    copy,
    date,
    time,
    fromBank: txn.fromBankId ? getBank(txn.fromBankId) : undefined,
    toBank: getBankByName(txn.bankName),
    mode: paymentMethodLabel(txn.paymentMethod, txn.upiId),
    onHome: () => !previewMode && nav({ to: "/" }),
    onShare: () => !previewMode && void shareReceipt(txn),
  };

  if (txn.status !== "success") {
    return <TrxnIntFailure txn={txn} settings={settings} presetKey={cfg.activeFailed} previewMode={previewMode} />;
  }

  const body = key === "int3" ? <Int3 {...ctx} />
    : key === "int2" ? <Int2 {...ctx} />
      : key === "int4" ? <Int4 {...ctx} />
        : key === "int5" ? <Int5 {...ctx} />
          : key === "int6" ? <Int6 {...ctx} />
            : key === "int7" ? <Int7 {...ctx} />
              : key === "int8" ? <Int8 {...ctx} />
                : <Int1 {...ctx} />;

  return (
    <div
      className={`app-screen ${previewMode ? "app-screen-preview w-full" : "min-h-screen w-full flex justify-center"}`}
      style={{
        background: st.bg,
        color: st.textColor,
        fontSize: st.bodySize,
        fontFamily: fontFamily(st.titleFont),
      }}
    >
      <div className={previewMode ? "w-full pb-6" : "w-full max-w-md pb-10"}>
        {body}
        <p className="mx-auto max-w-md px-4 text-center text-xs text-muted-foreground">{statusUi(txn.status).message}</p>
        <p className="mx-auto max-w-md px-4 py-3 text-center text-[10px] font-bold text-muted-foreground">
          TEST / SIMULATED TRANSACTION · NOT BANK CONFIRMED · NO ACTUAL BANK OR UPI TRANSFER WAS MADE
        </p>
        {extraSlot && <div className="px-4 pb-5">{extraSlot}</div>}
      </div>
    </div>
  );
}

/* ── shared pieces ─────────────────────────────────────────────────── */

function TopBar({
  title,
  st,
  settings,
  onBack,
  right,
}: {
  title?: string;
  st: TrxnIntStyle;
  settings: AppSettings;
  onBack: () => void;
  right?: ReactNode;
}) {
  return (
    <div className="header-gap" style={{ padding: `${st.padding * 0.75}px ${st.margin}px`, background: st.headerBg }}>
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 font-semibold" style={{ fontSize: st.titleSize }}>
          <ArrowLeft className="h-5 w-5" /> {title}
        </button>
        {right}
      </div>
      <AppBrandingLockup settings={settings} background={false} foregroundColor={st.textColor} />
    </div>
  );
}

function Row({
  label,
  value,
  st,
  copyable,
  onCopy,
}: {
  label: string;
  value: ReactNode;
  st: TrxnIntStyle;
  copyable?: boolean;
  onCopy?: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4" style={{ fontSize: st.bodySize }}>
      <span style={{ color: st.mutedColor }}>{label}</span>
      <span className="max-w-[60%] text-right font-semibold break-words inline-flex items-center gap-1.5 justify-end">
        {value}
        {copyable && <CopyControl st={st} onCopy={onCopy!} />}
      </span>
    </div>
  );
}

function CopyControl({ st, onCopy }: { st: TrxnIntStyle; onCopy: () => void }) {
  if (st.copyStyle === "text") {
    return (
      <button onClick={onCopy} className="text-xs font-semibold underline" style={{ color: st.accent }}>
        Copy
      </button>
    );
  }
  if (st.copyStyle === "chip") {
    return (
      <button
        onClick={onCopy}
        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
        style={{ background: `${st.accent}1f`, color: st.accent }}
      >
        <Copy className="h-3 w-3" /> Copy
      </button>
    );
  }
  return (
    <button onClick={onCopy} aria-label="Copy">
      <Copy className="h-4 w-4" style={{ color: st.mutedColor }} />
    </button>
  );
}

function cardStyle(st: TrxnIntStyle): CSSProperties {
  return {
    background: st.cardBg,
    borderRadius: st.radius,
    padding: st.padding,
    boxShadow: SHADOWS[st.shadow],
  };
}

function alignClass(a: TrxnIntStyle["receiverAlign"]) {
  return a === "center" ? "items-center text-center" : a === "right" ? "items-end text-right" : "items-start text-left";
}

function MoreDetails(ctx: Ctx) {
  const { st, show, txn, settings, date, time, mode, fromBank, toBank } = ctx;
  const [open, setOpen] = useState(st.moreDetailsDefaultOpen);
  useEffect(() => setOpen(st.moreDetailsDefaultOpen), [st.moreDetailsDefaultOpen]);
  const L = settings.screens.labels;
  if (!show("moreDetails")) return null;

  return (
    <div style={{ ...cardStyle(st), padding: 0, overflow: "hidden" }}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-center gap-2 font-semibold"
        style={{ padding: st.padding, fontSize: st.titleSize * 0.9 }}
      >
        {open ? L.lessDetails : L.moreDetails}
        <ChevronDown
          className="h-4 w-4 transition-transform duration-300"
          style={{ transform: open ? "rotate(180deg)" : "none", color: st.accent }}
        />
      </button>
      <div
        className="grid transition-all duration-300 ease-out"
        style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
      >
        <div className="overflow-hidden">
          <div
            className="border-t"
            style={{
              borderColor: `${st.mutedColor}33`,
              padding: st.padding,
              display: "grid",
              gap: st.spacing * 0.65,
            }}
          >
            {show("receiverName") && <Row st={st} label="Receiver Name" value={txn.beneficiaryName} />}
            {show("receiverBank") && (
              <Row
                st={st}
                label="Receiver Bank"
                value={
                  <span className="inline-flex items-center gap-2">
                    {show("receiverLogo") && toBank && <BankLogo bank={toBank} size="sm" />}
                    {txn.bankName || "UPI"}
                  </span>
                }
              />
            )}
            {show("receiverAccount") && (
              <Row
                st={st}
                label={txn.upiId ? "UPI ID" : "Receiver Account"}
                value={txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : "UPI")}
              />
            )}
            {show("senderBank") && (
              <Row
                st={st}
                label="Sender Bank"
                value={
                  <span className="inline-flex items-center gap-2">
                    {show("senderLogo") && fromBank && <BankLogo bank={fromBank} size="sm" />}
                    {txn.fromBankName ?? "Bank"}
                  </span>
                }
              />
            )}
            {show("senderAccount") && (
              <Row st={st} label="Sender Account" value={txn.fromAccountMasked ?? "—"} />
            )}
            {show("amount") && <Row st={st} label="Amount" value={formatINR(txn.amount)} />}
            {show("amountInWords") && (
              <Row st={st} label="Amount in Words" value={rupeesInWords(txn.amount)} />
            )}
            {show("status") && <Row st={st} label="Status" value={statusMeta(txn.status).label} />}
            {show("date") && <Row st={st} label="Date" value={date} />}
            {show("time") && <Row st={st} label="Time" value={time} />}
            {show("utr") && (
              <Row st={st} label="UTR" value={txn.utr} copyable onCopy={() => ctx.copy("UTR", txn.utr)} />
            )}
            {show("paymentMode") && <Row st={st} label="Payment Mode" value={mode} />}
            {show("remarks") && <Row st={st} label="Remarks" value={txn.note ?? ""} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionButtons(ctx: Ctx) {
  const { st, show, previewMode } = ctx;
  const all: { key: TrxnIntVisibilityKey; label: string; icon: typeof Check; onClick: () => void }[] = [
    { key: "shareButton", label: "Share", icon: Share2, onClick: ctx.onShare },
    { key: "splitExpense", label: "Split expense", icon: Split, onClick: () => !previewMode && toast.info("Split expense coming soon") },
    { key: "raiseComplaint", label: "Raise complaint", icon: HelpCircle, onClick: () => !previewMode && toast.info("Complaint flow coming soon") },
    { key: "viewBalance", label: "View balance", icon: Wallet, onClick: () => !previewMode && ctx.onHome() },
    { key: "needHelp", label: "Need help?", icon: HelpCircle, onClick: () => !previewMode && toast.info("Support: help@upi.in") },
  ];
  const items = all.filter((i) => show(i.key));
  if (items.length === 0 && !show("homeButton")) return null;

  const radius = st.buttonStyle === "pill" ? 999 : st.radius;
  return (
    <div style={{ display: "grid", gap: st.spacing * 0.6 }}>
      <div className="grid grid-cols-3 gap-2">
        {items.map((i) => {
          const Icon = i.icon;
          return (
            <button
              key={i.key}
              onClick={i.onClick}
              className="flex flex-col items-center gap-1.5 py-3 font-semibold"
              style={{
                borderRadius: radius,
                background: st.buttonStyle === "solid" ? `${st.accent}14` : "transparent",
                border: st.buttonStyle === "outline" ? `1px solid ${st.accent}` : "none",
                color: st.accent,
                fontSize: st.bodySize * 0.92,
              }}
            >
              <Icon className="h-5 w-5" /> {i.label}
            </button>
          );
        })}
      </div>
      {show("homeButton") && (
        <button
          onClick={ctx.onHome}
          className="w-full font-bold"
          style={{
            borderRadius: st.buttonStyle === "pill" ? 999 : radius,
            padding: `${st.padding * 0.85}px`,
            background: st.buttonStyle === "outline" ? "transparent" : st.buttonColor,
            border: st.buttonStyle === "outline" ? `1px solid ${st.buttonColor}` : "none",
            color: st.buttonStyle === "outline" ? st.buttonColor : st.buttonTextColor,
            fontSize: st.titleSize,
          }}
        >
          Home
        </button>
      )}
    </div>
  );
}

function Footer(ctx: Ctx) {
  const { st, show, settings } = ctx;
  if (!show("poweredBy") && !show("footer")) return null;
  return (
    <div className="text-center" style={{ color: st.mutedColor, fontSize: st.bodySize * 0.85, display: "grid", gap: 4 }}>
      {show("poweredBy") && <div>{st.poweredByText || settings.receiptPoweredBy}</div>}
      {show("footer") && <div>{st.footerText || settings.receiptFooter}</div>}
    </div>
  );
}

function Banner(ctx: Ctx) {
  if (!ctx.show("promoBanner")) return null;
  return <PromoBanner config={ctx.settings.banner} />;
}

/* ── INT 1 — compact statement ─────────────────────────────────────── */
function Int1(ctx: Ctx) {
  const { st, show, txn, date, time, toBank, fromBank, mode } = ctx;
  const sent = txn.type === "sent";
  const initial = (txn.beneficiaryName || "?").trim().charAt(0).toUpperCase();
  return (
    <div>
      <TopBar st={st} settings={ctx.settings} onBack={ctx.onHome} title="" right={show("shareButton") ? (
        <button onClick={ctx.onShare} aria-label="Share"><Share2 className="h-5 w-5" style={{ color: st.accent }} /></button>
      ) : null} />

      <div style={{ padding: `0 ${st.margin}px`, display: "grid", gap: st.spacing }}>
        <div className={`grid ${alignClass("center")}`} style={{ gap: 6, justifyItems: "center" }}>
          {show("amount") && (
            <div
              className="font-bold tracking-tight"
              style={{ fontSize: st.amountSize, fontFamily: fontFamily(st.amountFont) }}
            >
              {sent ? "- " : "+ "}
              {formatINR(txn.amount)}
            </div>
          )}
          {show("status") && (
            <div style={{ color: st.mutedColor }}>{sent ? "Debited" : "Credited"} · {statusMeta(txn.status).label}</div>
          )}
          {(show("date") || show("time")) && (
            <div style={{ color: st.mutedColor }}>
              {show("date") ? date : ""}
              {show("date") && show("time") ? " • " : ""}
              {show("time") ? time : ""}
            </div>
          )}
        </div>

        <div className={`flex gap-3 ${st.receiverAlign === "center" ? "justify-center" : st.receiverAlign === "right" ? "justify-end" : ""}`}>
          {show("receiverLogo") && (
            toBank ? (
              <BankLogo bank={toBank} size="lg" />
            ) : (
              <span
                className="grid place-items-center rounded-full font-bold text-white"
                style={{ width: st.logoSize, height: st.logoSize, background: st.accent }}
              >
                {initial}
              </span>
            )
          )}
          <div className={`grid ${alignClass(st.receiverAlign)}`} style={{ gap: 2 }}>
            {show("receiverName") && (
              <div className="font-bold uppercase" style={{ fontSize: st.titleSize }}>
                {txn.beneficiaryName}
              </div>
            )}
            {(show("receiverBank") || show("receiverAccount")) && (
              <div style={{ color: st.mutedColor }}>
                {show("receiverBank") ? txn.bankName : ""}{" "}
                {show("receiverAccount") ? (txn.upiId ? `UPI ID: ${txn.upiId}` : txn.accountNumber ? maskAccount(txn.accountNumber) : "") : ""}
              </div>
            )}
          </div>
        </div>

        {show("paymentMode") && (
          <div
            className="text-center font-medium"
            style={{ border: `1px solid ${st.mutedColor}44`, borderRadius: st.radius, padding: st.padding * 0.7 }}
          >
            {mode} on {ctx.settings.appName}
          </div>
        )}

        <MoreDetails {...ctx} />

        <div style={{ ...cardStyle(st), display: "grid", gap: st.spacing * 0.7 }}>
          <div className={`flex items-center gap-3 ${st.senderAlign === "center" ? "justify-center" : st.senderAlign === "right" ? "justify-end" : ""}`}>
            {show("senderLogo") && <BankLogo bank={fromBank} size="md" />}
            <div className={`grid ${alignClass(st.senderAlign)}`}>
              {show("senderBank") && <div className="font-bold" style={{ fontSize: st.titleSize }}>{txn.fromBankName ?? "Bank"}</div>}
              {show("senderAccount") && <div style={{ color: st.mutedColor }}>Savings: {txn.fromAccountMasked ?? "—"}</div>}
            </div>
          </div>
          {show("utr") && (
            <div>
              <div style={{ color: st.mutedColor }}>UPI Transaction ID</div>
              <div className="flex items-center gap-2 font-bold" style={{ fontSize: st.titleSize }}>
                {txn.utr} <CopyControl st={st} onCopy={() => ctx.copy("UTR", txn.utr)} />
              </div>
            </div>
          )}
          {show("bankingName") && (
            <div>
              <div style={{ color: st.mutedColor }}>From: {txn.fromBankName ?? "Bank"}</div>
              <div className="font-semibold">{txn.beneficiaryName}</div>
            </div>
          )}
          <div>
            <div style={{ color: st.mutedColor }}>{ctx.settings.appName} Transaction ID</div>
            <div className="font-bold break-all" style={{ fontSize: st.bodySize }}>{txn.txnId}</div>
          </div>
          {show("remarks") && <Row st={st} label="Remarks" value={txn.note ?? ""} />}
        </div>

        <Banner {...ctx} />
        <ActionButtons {...ctx} />
        <Footer {...ctx} />
      </div>
    </div>
  );
}

/* ── INT 2 — status timeline details ───────────────────────────────── */
function Int2(ctx: Ctx) {
  const { st, show, txn, date, time, fromBank, toBank, mode } = ctx;
  const [open, setOpen] = useState(true);
  const steps = [
    { label: `Amount credited to ${txn.beneficiaryName}`, done: txn.status === "success" },
    { label: `Amount debited from ${txn.fromBankName ?? "your account"}`, done: txn.status !== "failed" },
    { label: "Payment initiated", done: true },
  ];
  const line = `1px solid ${st.mutedColor}33`;
  return (
    <div>
      <TopBar st={st} settings={ctx.settings} onBack={ctx.onHome} title="Details" right={show("needHelp") ? (
        <button onClick={() => !ctx.previewMode && toast.info("Support: help@upi.in")}><HelpCircle className="h-5 w-5" style={{ color: st.accent }} /></button>
      ) : null} />

      <div style={{ padding: `0 ${st.margin}px ${st.spacing}px`, borderBottom: line, display: "grid", gap: 6 }}>
        {show("receiverAccount") && (
          <div style={{ color: st.mutedColor }}>{txn.upiId ? `UPI ID: ${txn.upiId}` : txn.accountNumber ? maskAccount(txn.accountNumber) : ""}</div>
        )}
        {show("amount") && (
          <div className="font-bold" style={{ fontSize: st.amountSize, fontFamily: fontFamily(st.amountFont) }}>
            {formatINR(txn.amount)}
          </div>
        )}
        {(show("date") || show("time")) && (
          <div style={{ color: st.mutedColor }}>
            {show("date") ? date : ""}{show("date") && show("time") ? ", " : ""}{show("time") ? time : ""}
          </div>
        )}
        {show("paymentMode") && (
          <div className="flex items-center gap-2" style={{ color: st.textColor }}>
            <Receipt className="h-4 w-4" /> {mode} on {ctx.settings.appName}
          </div>
        )}
      </div>

      {show("status") && (
        <div style={{ padding: `${st.spacing}px ${st.margin}px`, borderBottom: line }}>
          <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between font-bold" style={{ fontSize: st.titleSize }}>
            Status
            <ChevronDown className="h-4 w-4 transition-transform duration-300" style={{ transform: open ? "rotate(180deg)" : "none" }} />
          </button>
          <div className="flex items-center gap-2" style={{ marginTop: 10 }}>
            <StatusIcon status={txn.status} style={st} size={14} />
            <span className="font-semibold">{statusMeta(txn.status).label}</span>
          </div>
          <div className="grid transition-all duration-300 ease-out" style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}>
            <div className="overflow-hidden">
              <div style={{ display: "grid", gap: st.spacing, paddingTop: st.spacing }}>
                {steps.map((s) => (
                  <div key={s.label} className="flex items-start gap-2">
                    <StatusIcon status={s.done ? "success" : "pending"} style={st} size={13} />
                    <span style={{ paddingTop: 3 }}>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ padding: `${st.spacing}px ${st.margin}px`, borderBottom: line, display: "grid", gap: st.spacing }}>
        {(show("senderBank") || show("senderAccount")) && (
          <div>
            <div className="font-bold" style={{ fontSize: st.titleSize }}>From</div>
            <div className={`mt-2 flex items-center gap-3 ${st.senderAlign === "center" ? "justify-center" : st.senderAlign === "right" ? "justify-end" : ""}`}>
              {show("senderLogo") && <BankLogo bank={fromBank} size="md" />}
              <div className={`grid ${alignClass(st.senderAlign)}`}>
                {show("senderAccount") && <div className="font-semibold">Savings: {txn.fromAccountMasked ?? "—"}</div>}
                {show("senderBank") && <div style={{ color: st.mutedColor }}>{txn.fromBankName ?? "Bank"}</div>}
              </div>
            </div>
          </div>
        )}
        {(show("receiverBank") || show("receiverAccount") || show("receiverName")) && (
          <div>
            <div className="font-bold" style={{ fontSize: st.titleSize }}>To</div>
            <div className={`mt-2 flex items-center gap-3 ${st.receiverAlign === "center" ? "justify-center" : st.receiverAlign === "right" ? "justify-end" : ""}`}>
              {show("receiverLogo") && <BankLogo bank={toBank} size="md" />}
              <div className={`grid ${alignClass(st.receiverAlign)}`}>
                {show("receiverName") && <div className="font-semibold">{txn.beneficiaryName}</div>}
                {show("receiverAccount") && (
                  <div style={{ color: st.mutedColor }}>{txn.upiId ? `UPI ID: ${txn.upiId}` : txn.accountNumber ? maskAccount(txn.accountNumber) : "UPI"}</div>
                )}
                {show("receiverBank") && <div style={{ color: st.mutedColor }}>{txn.bankName}</div>}
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: `${st.spacing}px ${st.margin}px`, display: "grid", gap: st.spacing * 0.7 }}>
        <div className="font-bold" style={{ fontSize: st.titleSize }}>Transaction Details</div>
        {show("utr") && (
          <div>
            <div style={{ color: st.mutedColor }}>UPI Transaction ID</div>
            <div
              className="mt-1 inline-flex items-center gap-2 font-semibold"
              style={{ background: `${st.accent}14`, borderRadius: st.radius || 8, padding: "6px 10px" }}
            >
              {txn.utr} <CopyControl st={st} onCopy={() => ctx.copy("UTR", txn.utr)} />
            </div>
          </div>
        )}
        {show("bankingName") && <Row st={st} label="Banking Name" value={txn.bankName || "UPI"} />}
        {show("amountInWords") && <Row st={st} label="Amount in Words" value={rupeesInWords(txn.amount)} />}
        {show("remarks") && <Row st={st} label="Remarks" value={txn.note ?? ""} />}
        <Row st={st} label={`${ctx.settings.appName} Transaction ID`} value={txn.txnId} />
        <MoreDetails {...ctx} />
        <Banner {...ctx} />
        <ActionButtons {...ctx} />
        <Footer {...ctx} />
      </div>
    </div>
  );
}

/* ── INT 3 — BHIM style ────────────────────────────────────────────── */
function Int3(ctx: Ctx) {
  const { st, show, txn, date, time, toBank, fromBank, mode } = ctx;
  const label =
    txn.status === "success" ? "Paid" : txn.status === "failed" ? "Failed" : statusMeta(txn.status).label;
  return (
    <div>
      <div
        style={{
          background: st.headerBg,
          padding: `${st.padding}px ${st.margin}px ${st.padding * 2.2}px`,
          borderBottomLeftRadius: st.radius * 1.6,
          borderBottomRightRadius: st.radius * 1.6,
          color: "#ffffff",
          textAlign: "center",
          position: "relative",
        }}
      >
        <button onClick={ctx.onHome} className="absolute left-4 top-4" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <AppBrandingLockup settings={ctx.settings} background={false} />
        <div className="mt-3 grid justify-items-center gap-2">
          <StatusIcon status={txn.status} style={st} size={26} tone="#ffffff" onTone={st.headerBg} />
          {show("status") && (
            <div className="font-semibold" style={{ fontSize: st.titleSize }}>
              {label}
            </div>
          )}
          {show("amount") && (
            <div className="font-bold" style={{ fontSize: st.amountSize, fontFamily: fontFamily(st.amountFont) }}>
              {formatINR(txn.amount)}
            </div>
          )}
          {show("amountInWords") && <div style={{ opacity: 0.9 }}>{rupeesInWords(txn.amount)}</div>}
        </div>
      </div>

      <div style={{ padding: `${st.spacing}px ${st.margin}px`, display: "grid", gap: st.spacing }}>
        <div style={{ ...cardStyle(st), display: "grid", gap: st.spacing * 0.8 }}>
          {(show("bankingName") || show("receiverName")) && (
            <div className={`grid ${alignClass(st.receiverAlign)}`} style={{ gap: 4 }}>
              <span style={{ color: st.mutedColor }}>Banking Name</span>
              <span className="inline-flex items-center gap-2 font-bold uppercase" style={{ fontSize: st.titleSize }}>
                {show("receiverLogo") && toBank && <BankLogo bank={toBank} size="sm" />}
                {txn.beneficiaryName}
              </span>
              {show("receiverBank") && <span style={{ color: st.mutedColor }}>{txn.bankName}</span>}
              {show("receiverAccount") && (
                <span style={{ color: st.mutedColor }}>
                  {txn.upiId ? `UPI ID: ${txn.upiId}` : txn.accountNumber ? maskAccount(txn.accountNumber) : "UPI"}
                </span>
              )}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3" style={{ borderTop: `1px solid ${st.mutedColor}22`, paddingTop: st.spacing * 0.7 }}>
            {show("utr") && (
              <div>
                <div style={{ color: st.mutedColor }}>Transaction ID</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-semibold">
                  {txn.utr} <CopyControl st={st} onCopy={() => ctx.copy("UTR", txn.utr)} />
                </div>
              </div>
            )}
            {(show("date") || show("time")) && (
              <div className="text-right">
                <div style={{ color: st.mutedColor }}>Date &amp; Time</div>
                <div className="mt-0.5 font-semibold">
                  {show("date") ? date : ""}
                  {show("date") && show("time") ? ", " : ""}
                  {show("time") ? time : ""}
                </div>
              </div>
            )}
          </div>
          {(show("senderBank") || show("senderAccount")) && (
            <div className={`flex items-center gap-2 ${st.senderAlign === "center" ? "justify-center" : st.senderAlign === "right" ? "justify-end" : ""}`} style={{ borderTop: `1px solid ${st.mutedColor}22`, paddingTop: st.spacing * 0.7 }}>
              {show("senderLogo") && <BankLogo bank={fromBank} size="sm" />}
              <span className="font-medium">
                {show("senderBank") ? (txn.fromBankName ?? "Bank") : ""}{" "}
                {show("senderAccount") ? (txn.fromAccountMasked ?? "") : ""}
              </span>
            </div>
          )}
          {show("paymentMode") && <Row st={st} label="Payment Mode" value={mode} />}
          {show("remarks") && <Row st={st} label="Remarks" value={txn.note ?? ""} />}
        </div>

        <MoreDetails {...ctx} />
        <Banner {...ctx} />
        <ActionButtons {...ctx} />
        <Footer {...ctx} />
      </div>
    </div>
  );
}

function ReceiptIdentity({ ctx, sender = false }: { ctx: Ctx; sender?: boolean }) {
  const { st, txn, show, toBank, fromBank } = ctx;
  const bank = sender ? fromBank : toBank;
  const name = sender ? (txn.fromBankName ?? "Bank") : txn.beneficiaryName;
  const identity = sender ? txn.fromAccountMasked : (txn.upiId ? `UPI ID: ${txn.upiId}` : txn.accountNumber ? maskAccount(txn.accountNumber) : "UPI");
  const visible = sender ? show("senderBank") || show("senderAccount") : show("receiverName") || show("receiverBank") || show("receiverAccount");
  if (!visible) return null;
  return (
    <div className="flex min-w-0 items-center gap-3" style={{ padding: st.padding, background: st.cardBg, borderRadius: st.radius, boxShadow: SHADOWS[st.shadow] }}>
      {(sender ? show("senderLogo") : show("receiverLogo")) && <BankLogo bank={bank} size="md" />}
      <div className="min-w-0 flex-1">
        {!sender && show("receiverName") && <div className="truncate font-semibold" style={{ fontSize: st.titleSize }}>{name}</div>}
        {(sender ? show("senderBank") : show("receiverBank")) && <div className="truncate font-semibold">{sender ? name : txn.bankName}</div>}
        {(sender ? show("senderAccount") : show("receiverAccount")) && <div className="break-all" style={{ color: st.mutedColor }}>{identity || "—"}</div>}
      </div>
      {sender && show("senderAccount") && <span className="shrink-0 text-xs" style={{ color: st.mutedColor }}>From</span>}
    </div>
  );
}

function ReceiptFacts({ ctx }: { ctx: Ctx }) {
  const { txn, st, show, date, time, mode, settings } = ctx;
  return (
    <div style={{ ...cardStyle(st), display: "grid", gap: st.spacing * 0.8 }}>
      {show("date") && <Row st={st} label="Date" value={`${date}${show("time") ? `, ${time}` : ""}`} />}
      {!show("date") && show("time") && <Row st={st} label="Time" value={time} />}
      {show("paymentMode") && <Row st={st} label="Payment Mode" value={mode} />}
      {show("status") && <Row st={st} label="Status" value={statusMeta(txn.status).label} />}
      {show("utr") && <Row st={st} label="UPI Ref No." value={txn.utr || "—"} copyable onCopy={() => ctx.copy("UTR", txn.utr)} />}
      {show("remarks") && <Row st={st} label="Remarks" value={txn.note || "Payment completed"} />}
      <Row st={st} label={`${settings.appName} Transaction ID`} value={txn.txnId} />
    </div>
  );
}

function ReceiptSummary({ ctx, compact = false }: { ctx: Ctx; compact?: boolean }) {
  const { txn, st, show } = ctx;
  return (
    <div className="grid justify-items-center text-center" style={{ gap: st.spacing * 0.35 }}>
      {show("status") && <div className="font-bold" style={{ color: txn.status === "failed" ? "#dc2626" : st.accent, fontSize: st.titleSize }}>{statusMeta(txn.status).label}</div>}
      {show("amount") && <div className="font-bold tabular-nums" style={{ fontSize: compact ? st.amountSize * 0.86 : st.amountSize, fontFamily: fontFamily(st.amountFont) }}>{formatINR(txn.amount)}</div>}
      {show("amountInWords") && <div style={{ color: st.mutedColor }}>{rupeesInWords(txn.amount)}</div>}
      {show("date") || show("time") ? <div style={{ color: st.mutedColor }}>{show("date") ? ctx.date : ""}{show("date") && show("time") ? " · " : ""}{show("time") ? ctx.time : ""}</div> : null}
    </div>
  );
}

function ReceiptActions({ ctx }: { ctx: Ctx }) {
  const { st, show } = ctx;
  const items = [
    ...(show("shareButton") ? [{ label: "Share receipt", onClick: ctx.onShare, icon: true }] : []),
    { label: "Done", onClick: ctx.onHome, icon: false },
  ];
  return (
    <div className={`grid gap-2 ${items.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
      {items.map((item) => <button key={item.label} onClick={item.onClick} className="inline-flex min-w-0 items-center justify-center gap-2 px-3 py-3 font-semibold" style={{ background: item.icon ? "transparent" : st.buttonColor, color: item.icon ? st.buttonColor : st.buttonTextColor, border: `1px solid ${st.buttonColor}`, borderRadius: st.buttonStyle === "pill" ? 999 : st.radius }}>{item.icon && <Share2 className="h-4 w-4 shrink-0" />}{item.label}</button>)}
    </div>
  );
}

function Int4(ctx: Ctx) {
  const { st } = ctx;
  return <div>
    <TopBar st={st} settings={ctx.settings} onBack={ctx.onHome} title="" right={<button onClick={ctx.onShare} aria-label="Share receipt"><Share2 className="h-5 w-5" /></button>} />
    <div style={{ padding: `0 ${st.margin}px`, display: "grid", gap: st.spacing }}>
      <ReceiptSummary ctx={ctx} />
      <ReceiptIdentity ctx={ctx} />
      <ReceiptIdentity ctx={ctx} sender />
      <ReceiptFacts ctx={ctx} />
      <ReceiptActions ctx={ctx} />
      <Footer {...ctx} />
    </div>
  </div>;
}

function Int5(ctx: Ctx) {
  const { st, txn, show } = ctx;
  return <div>
    <div style={{ background: st.headerBg, color: "#fff", padding: `${st.padding * 1.2}px ${st.margin}px`, borderBottomLeftRadius: st.radius * 1.3, borderBottomRightRadius: st.radius * 1.3 }}>
      <TopBar st={{ ...st, headerBg: "transparent" }} settings={ctx.settings} onBack={ctx.onHome} title="" right={<button onClick={ctx.onShare} aria-label="Share receipt"><Share2 className="h-5 w-5" /></button>} />
      <ReceiptSummary ctx={ctx} />
    </div>
    <div style={{ padding: `${st.spacing}px ${st.margin}px`, display: "grid", gap: st.spacing }}>
      <ReceiptIdentity ctx={ctx} />
      <ReceiptIdentity ctx={ctx} sender />
      <ReceiptFacts ctx={ctx} />
      {show("remarks") && <div style={{ ...cardStyle(st), color: st.mutedColor }}>{txn.note || "Payment completed"}</div>}
      <ReceiptActions ctx={ctx} />
      <Footer {...ctx} />
    </div>
  </div>;
}

function Int6(ctx: Ctx) {
  const { st, txn } = ctx;
  const failed = txn.status === "failed";
  const steps = ["Payment initiated", "Processing payment", failed ? "Payment failed" : statusMeta(txn.status).label];
  return <div>
    <TopBar st={st} settings={ctx.settings} onBack={ctx.onHome} title="Transaction Details" right={<button onClick={ctx.onShare} aria-label="Share receipt"><Share2 className="h-5 w-5" /></button>} />
    <div style={{ padding: `0 ${st.margin}px`, display: "grid", gap: st.spacing }}>
      <ReceiptSummary ctx={ctx} compact />
      <div style={{ ...cardStyle(st), display: "grid", gap: st.spacing }}>
        {steps.map((step, index) => <div key={`${step}-${index}`} className="flex items-center gap-3">
          <StatusIcon status={index === steps.length - 1 ? txn.status : "success"} style={st} size={14} />
          <span className="font-semibold">{step}</span>
        </div>)}
      </div>
      <ReceiptIdentity ctx={ctx} />
      <ReceiptIdentity ctx={ctx} sender />
      <ReceiptFacts ctx={ctx} />
      <MoreDetails {...ctx} />
      <ReceiptActions ctx={ctx} />
      <Footer {...ctx} />
    </div>
  </div>;
}

function Int7(ctx: Ctx) {
  const { st, txn } = ctx;
  return <div>
    <header style={{ background: st.headerBg, color: "#fff", padding: `${st.padding}px ${st.margin}px` }}>
      <TopBar st={{ ...st, headerBg: "transparent" }} settings={ctx.settings} onBack={ctx.onHome} title={statusMeta(txn.status).label} right={<button onClick={ctx.onShare} aria-label="Share receipt"><Share2 className="h-5 w-5" /></button>} />
    </header>
    <div style={{ padding: `${st.spacing}px ${st.margin}px`, display: "grid", gap: st.spacing }}>
      <section style={{ ...cardStyle(st), border: `1px solid ${st.mutedColor}33`, display: "grid", gap: st.spacing }}>
        <ReceiptSummary ctx={ctx} compact />
        {ctx.show("remarks") && <div style={{ color: st.mutedColor, borderBottom: `1px solid ${st.mutedColor}33`, paddingBottom: st.spacing }}>Notes: {txn.note || "Paid via UPI"}</div>}
        <div style={{ display: "grid", gap: st.spacing * 0.65 }}>
          <div style={{ color: st.mutedColor }}>Paid to</div><ReceiptIdentity ctx={ctx} />
          <div style={{ color: st.mutedColor }}>Debited from</div><ReceiptIdentity ctx={ctx} sender />
        </div>
        <ReceiptFacts ctx={ctx} />
        <ReceiptActions ctx={ctx} />
      </section>
      <Footer {...ctx} />
    </div>
  </div>;
}

function Int8(ctx: Ctx) {
  const { st } = ctx;
  return <div>
    <TopBar st={st} settings={ctx.settings} onBack={ctx.onHome} title="" right={<button onClick={ctx.onShare} aria-label="Share receipt"><Share2 className="h-5 w-5" style={{ color: st.accent }} /></button>} />
    <div style={{ padding: `0 ${st.margin}px`, display: "grid", gap: st.spacing }}>
      <div style={{ ...cardStyle(st), display: "grid", justifyItems: "center", gap: st.spacing }}>
        <StatusIcon status={ctx.txn.status} style={st} size={30} />
        <ReceiptSummary ctx={ctx} />
      </div>
      <ReceiptIdentity ctx={ctx} />
      <ReceiptIdentity ctx={ctx} sender />
      <ReceiptFacts ctx={ctx} />
      <MoreDetails {...ctx} />
      <ReceiptActions ctx={ctx} />
      <Footer {...ctx} />
    </div>
  </div>;
}
