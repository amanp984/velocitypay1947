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
import { getBank, getBankByName } from "@/lib/banks";
import { BankLogo } from "@/components/upi/BankLogo";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { rupeesInWords } from "@/lib/amount-in-words";
import { shareReceipt } from "@/lib/receipt-image";
import { statusMeta } from "@/lib/screen-config";
import type { AppSettings } from "@/lib/app-settings";
import { normalizeSizeLayout, scaleStyle, screenScale, useScreenScale } from "@/lib/size-layout";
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
}: {
  txn: Transaction;
  settings: AppSettings;
  presetKey?: string;
  previewMode?: boolean;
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
    mode: txn.upiId ? "UPI" : "Bank Account",
    onHome: () => !previewMode && nav({ to: "/" }),
    onShare: () => !previewMode && void shareReceipt(txn),
  };

  const body =
    key === "int3" ? <Int3 {...ctx} /> : key === "int2" ? <Int2 {...ctx} /> : <Int1 {...ctx} />;

  return (
    <div
      className={previewMode ? "w-full" : "min-h-screen w-full flex justify-center"}
      style={{
        background: st.bg,
        color: st.textColor,
        fontSize: st.bodySize,
        fontFamily: fontFamily(st.titleFont),
      }}
    >
      <div className={previewMode ? "w-full pb-6" : "w-full max-w-md pb-10"}>{body}</div>
    </div>
  );
}

/* ── shared pieces ─────────────────────────────────────────────────── */

function TopBar({
  title,
  st,
  onBack,
  right,
}: {
  title?: string;
  st: TrxnIntStyle;
  onBack: () => void;
  right?: ReactNode;
}) {
  return (
    <div
      className="header-gap flex items-center justify-between"
      style={{ padding: `${st.padding * 0.75}px ${st.margin}px`, background: st.headerBg }}
    >
      <button onClick={onBack} className="flex items-center gap-2 font-semibold" style={{ fontSize: st.titleSize }}>
        <ArrowLeft className="h-5 w-5" /> {title}
      </button>
      {right}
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
                label="Receiver Account"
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
            {show("remarks") && txn.note && <Row st={st} label="Remarks" value={txn.note} />}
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
      <TopBar st={st} onBack={ctx.onHome} title="" right={show("shareButton") ? (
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
                {show("receiverAccount") ? (txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : "")) : ""}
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
              <div className="font-semibold">{txn.upiId ?? txn.beneficiaryName}</div>
            </div>
          )}
          <div>
            <div style={{ color: st.mutedColor }}>{ctx.settings.appName} Transaction ID</div>
            <div className="font-bold break-all" style={{ fontSize: st.bodySize }}>{txn.txnId}</div>
          </div>
          {show("remarks") && txn.note && <Row st={st} label="Remarks" value={txn.note} />}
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
      <TopBar st={st} onBack={ctx.onHome} title="Details" right={show("needHelp") ? (
        <button onClick={() => !ctx.previewMode && toast.info("Support: help@upi.in")}><HelpCircle className="h-5 w-5" style={{ color: st.accent }} /></button>
      ) : null} />

      <div style={{ padding: `0 ${st.margin}px ${st.spacing}px`, borderBottom: line, display: "grid", gap: 6 }}>
        {show("receiverAccount") && (
          <div style={{ color: st.mutedColor }}>{txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : "")}</div>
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
                  <div style={{ color: st.mutedColor }}>{txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : "UPI")}</div>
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
        {show("remarks") && txn.note && <Row st={st} label="Remarks" value={txn.note} />}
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
        <div className="font-semibold" style={{ fontSize: st.titleSize * 0.95 }}>
          {ctx.settings.appName}
        </div>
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
                  {txn.upiId ?? (txn.accountNumber ? maskAccount(txn.accountNumber) : "UPI")}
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
          {show("remarks") && txn.note && <Row st={st} label="Remarks" value={txn.note} />}
        </div>

        <MoreDetails {...ctx} />
        <Banner {...ctx} />
        <ActionButtons {...ctx} />
        <Footer {...ctx} />
      </div>
    </div>
  );
}
