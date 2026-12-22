/**
 * Post-payment success receipt, rendered from the admin-owned RECEIPT
 * presets (`settings.receiptInt`). Four independent layouts with full
 * styling, label and visibility control. Presentation only.
 */
import { Link, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, Check, Clock, Copy, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { BankLogo } from "@/components/upi/BankLogo";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { getBank } from "@/lib/banks";
import { statusUi } from "@/lib/txn-status";
import { rupeesInWords } from "@/lib/amount-in-words";
import { shareReceipt } from "@/lib/receipt-image";
import { formatINR, maskAccount, type Transaction } from "@/lib/upi-store";
import { SHADOWS, fontFamily, type ReceiptPreset } from "@/lib/receipt-int";
import type { AppSettings } from "@/lib/app-settings";
import upiPoweredStrip from "@/assets/upi-powered-strip.png.asset.json";
import { normalizeSizeLayout, scaleStyle, screenScale, useScreenScale } from "@/lib/size-layout";

const ANIM: Record<ReceiptPreset["style"]["animation"], string> = {
  none: "",
  fade: "animate-in fade-in duration-300",
  slide: "animate-in slide-in-from-bottom-3 duration-300",
  pop: "animate-in zoom-in-95 duration-300",
};

function StatusGlyph({ status, size, color }: { status: Transaction["status"]; size: number; color: string }) {
  const cls = { width: size, height: size, color } as React.CSSProperties;
  if (status === "failed") return <AlertTriangle style={cls} strokeWidth={2.5} />;
  if (status === "pending") return <Clock style={cls} strokeWidth={2.5} />;
  if (status === "processing") return <Loader2 style={cls} strokeWidth={2.5} />;
  return <Check style={cls} strokeWidth={3} />;
}

function copyText(label: string, val: string) {
  try {
    navigator.clipboard.writeText(val);
    toast.success(`${label} copied`);
  } catch {
    /* preview */
  }
}

export function ReceiptIntScreen({
  txn,
  settings,
  previewMode = false,
  extraSlot,
}: {
  txn: Transaction;
  settings: AppSettings;
  previewMode?: boolean;
  extraSlot?: React.ReactNode;
}) {
  const cfg = settings.receiptInt;
  const p = cfg.presets[cfg.active];
  const sl = normalizeSizeLayout(settings.sizeLayout);
  useScreenScale(sl, "receipt", !previewMode);
  const st = scaleStyle(p.style, screenScale(sl, "receipt"));
  const L = p.labels;
  const v = p.visibility;
  const nav = useNavigate();

  const dt = new Date(txn.createdAt);
  const dateTime = `${dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, ${dt.toLocaleTimeString(
    "en-IN",
    { hour: "numeric", minute: "2-digit", hour12: true },
  )}`;
  const receiver = txn.upiId ?? (txn.accountNumber ? `${txn.bankName} • ${maskAccount(txn.accountNumber)}` : txn.bankName);

  const iconRadius = st.iconShape === "circle" ? 999 : st.iconShape === "rounded" ? 16 : 6;

  const sui = statusUi(txn.status);
  const isOk = txn.status === "success";

  const icon = v.statusIcon ? (
    <div
      className="grid place-items-center"
      style={{
        height: st.iconSize,
        width: st.iconSize,
        borderRadius: iconRadius,
        backgroundColor: isOk ? st.iconBg : sui.tint,
        margin: st.align === "center" ? "0 auto" : undefined,
        boxShadow: SHADOWS[st.shadow],
      }}
    >
      <StatusGlyph status={txn.status} size={st.iconSize * 0.5} color={isOk ? st.iconColor : sui.color} />
    </div>
  ) : null;

  const btn = (kind: "primary" | "ghost"): React.CSSProperties => {
    const radius = st.buttonStyle === "pill" ? 999 : Math.min(st.radius, 16);
    if (st.buttonStyle === "outline" || kind === "ghost")
      return { borderRadius: radius, border: `1px solid ${st.buttonColor}`, color: st.buttonColor, background: "transparent" };
    if (st.buttonStyle === "soft")
      return { borderRadius: radius, backgroundColor: `${st.buttonColor}26`, color: st.buttonColor };
    return { borderRadius: radius, backgroundColor: st.buttonColor, color: st.buttonTextColor };
  };

  const detailRows: { k: string; val: string; copy?: boolean }[] = [];
  if (v.txnId) detailRows.push({ k: L.txnIdLabel, val: txn.txnId });
  if (v.utr) detailRows.push({ k: L.utrLabel, val: txn.utr, copy: true });
  if (v.dateTime) detailRows.push({ k: L.dateLabel, val: dateTime });
  if (v.mode) detailRows.push({ k: L.modeLabel, val: L.modeValue });
  detailRows.push({ k: "Status", val: sui.label });
  if (v.note) detailRows.push({ k: "Note", val: txn.note ?? "" });

  const rows = (
    <div style={{ display: "grid", gap: 10 }}>
      {detailRows.map((r) => (
        <div key={r.k} className="flex items-start justify-between gap-3">
          <span style={{ fontSize: st.bodySize, color: st.mutedColor }}>{r.k}</span>
          {r.copy ? (
            <button
              onClick={() => copyText(r.k, r.val)}
              className="inline-flex items-center gap-1.5 text-right"
              style={{ fontSize: st.bodySize, fontWeight: 600 }}
            >
              {r.val} <Copy style={{ height: 13, width: 13, color: st.mutedColor }} />
            </button>
          ) : (
            <span className="text-right" style={{ fontSize: st.bodySize, fontWeight: 600 }}>
              {r.val}
            </span>
          )}
        </div>
      ))}
    </div>
  );

  const parties = (
    <div style={{ display: "grid", gap: 10 }}>
      {v.paidTo && (
        <div className="flex items-center justify-between gap-3">
          <span style={{ fontSize: st.bodySize, color: st.mutedColor }}>{L.paidToLabel}</span>
          <span className="text-right">
            <span style={{ fontSize: st.bodySize + 1, fontWeight: 700 }}>{txn.beneficiaryName}</span>
            {v.receiverDetail && (
              <span className="block truncate" style={{ fontSize: st.bodySize - 2, color: st.mutedColor }}>
                {receiver}
              </span>
            )}
          </span>
        </div>
      )}
      {v.fromAccount && (
        <div className="flex items-center justify-between gap-3">
          <span style={{ fontSize: st.bodySize, color: st.mutedColor }}>{L.fromLabel}</span>
          <span className="inline-flex items-center gap-2 text-right">
            {v.bankLogo && txn.fromBankId && <BankLogo bank={getBank(txn.fromBankId)} size="sm" />}
            <span style={{ fontSize: st.bodySize, fontWeight: 600 }}>
              {txn.fromBankName ?? ""} {txn.fromAccountMasked ?? ""}
            </span>
          </span>
        </div>
      )}
    </div>
  );

  const amountBlock = v.amount ? (
    <div style={{ textAlign: st.align }}>
      <div style={{ fontSize: st.amountSize, fontWeight: 800, fontFamily: fontFamily(st.titleFont), lineHeight: 1.1 }}>
        {formatINR(txn.amount)}
      </div>
      {v.amountInWords && (
        <div className="mt-1" style={{ fontSize: st.bodySize - 2, color: st.mutedColor }}>
          {rupeesInWords(txn.amount)}
        </div>
      )}
    </div>
  ) : null;

  const actions = (
    <div className="flex gap-2.5">
      {v.shareButton && (
        <button
          onClick={() => !previewMode && shareReceipt(txn)}
          className="flex-1 inline-flex items-center justify-center gap-2 py-3"
          style={{ ...btn("ghost"), fontWeight: 600, fontSize: st.bodySize + 1 }}
        >
          <Share2 className="h-4 w-4" /> {L.shareLabel}
        </button>
      )}
      {v.receiptButton && !previewMode && (
        <Link
          to="/history/$txnId"
          params={{ txnId: txn.id }}
          className="flex-1 inline-flex items-center justify-center py-3"
          style={{ ...btn("primary"), fontWeight: 600, fontSize: st.bodySize + 1 }}
        >
          {L.receiptLabel}
        </Link>
      )}
      {v.doneButton && !previewMode && (
        <button
          onClick={() => nav({ to: "/" })}
          className="flex-1 inline-flex items-center justify-center py-3"
          style={{ ...btn("primary"), fontWeight: 600, fontSize: st.bodySize + 1 }}
        >
          {L.doneLabel}
        </button>
      )}
    </div>
  );

  const footer = (
    <div className="flex flex-col items-center gap-1.5 pt-2">
      {v.poweredBy && <img src={upiPoweredStrip.url} alt="Powered by UPI" style={{ height: 44, opacity: 0.9 }} />}
      {v.footerText && <div style={{ fontSize: st.bodySize - 3, color: st.mutedColor }}>{L.footerText}</div>}
    </div>
  );

  const heading = (
    <div style={{ textAlign: st.align }}>
      {icon}
      {v.statusTitle && (
        <h1
          className="mt-3"
          style={{
            fontSize: st.titleSize,
            fontWeight: 700,
            fontFamily: fontFamily(st.titleFont),
            color: isOk ? st.heroText : sui.color,
          }}
        >
          {isOk ? L.statusTitle : sui.title}
        </h1>
      )}
      {v.subtitle && (
        <p className="mt-1" style={{ fontSize: st.bodySize, color: st.mutedColor }}>
          {sui.message}
        </p>
      )}
    </div>
  );

  const card = (children: React.ReactNode, extra?: React.CSSProperties) => (
    <div
      style={{
        backgroundColor: st.cardBg,
        borderRadius: st.radius,
        padding: st.padding,
        boxShadow: SHADOWS[st.shadow],
        ...extra,
      }}
    >
      {children}
    </div>
  );

  let body: React.ReactNode;
  if (p.layout === "r2") {
    body = (
      <>
        {heading}
        {card(
          <>
            {amountBlock}
            <div className="mt-4" style={{ borderTop: `1px dashed ${st.mutedColor}55`, paddingTop: 14 }}>
              {parties}
            </div>
          </>,
        )}
        {card(rows)}
        {actions}
        {footer}
      </>
    );
  } else if (p.layout === "r3") {
    body = (
      <>
        {heading}
        {amountBlock}
        {card(parties, { border: `1px solid ${st.mutedColor}33` })}
        {card(rows, { border: `1px solid ${st.mutedColor}33` })}
        {actions}
        {footer}
      </>
    );
  } else if (p.layout === "r4") {
    body = (
      <>
        {card(
          <>
            {heading}
            <div className="mt-4">{amountBlock}</div>
            <div
              className="my-4"
              style={{
                borderTop: `2px dashed ${st.mutedColor}66`,
                marginLeft: -st.padding,
                marginRight: -st.padding,
              }}
            />
            {parties}
            <div className="mt-4">{rows}</div>
          </>,
        )}
        {actions}
        {footer}
      </>
    );
  } else {
    body = (
      <>
        {heading}
        {card(
          <div style={{ textAlign: st.align }}>
            {v.paidTo && <div style={{ fontSize: st.bodySize + 4, fontWeight: 700 }}>{txn.beneficiaryName}</div>}
            {v.receiverDetail && (
              <div className="truncate" style={{ fontSize: st.bodySize - 1, color: st.mutedColor }}>
                {receiver}
              </div>
            )}
            <div className="mt-4">{amountBlock}</div>
            {v.utr && (
              <button
                onClick={() => copyText(L.utrLabel, txn.utr)}
                className="mt-3 inline-flex items-center gap-1.5"
                style={{ fontSize: st.bodySize - 1, color: st.mutedColor }}
              >
                {L.utrLabel}: {txn.utr} <Copy style={{ height: 12, width: 12 }} />
              </button>
            )}
            {v.viewDetails && !previewMode && (
              <Link
                to="/history/$txnId"
                params={{ txnId: txn.id }}
                className="mt-4 block underline underline-offset-4"
                style={{ fontWeight: 600, fontSize: st.bodySize + 1 }}
              >
                {L.detailsLabel}
              </Link>
            )}
          </div>,
        )}
        {card(rows, { backgroundColor: `${st.cardBg}` })}
        {v.fromAccount && card(parties)}
        {actions}
        {footer}
      </>
    );
  }

  return (
    <div
      className={`app-screen ${previewMode ? "app-screen-preview" : ""} ${ANIM[st.animation]}`}
      style={{
        backgroundColor: st.bg,
        color: st.textColor,
        fontFamily: fontFamily(st.bodyFont),
        minHeight: previewMode ? undefined : "100dvh",
      }}
    >
      <div
        className="screen-pad mx-auto w-full max-w-md overflow-x-hidden pb-8"
        style={{ background: st.heroBg, display: "grid", gap: st.spacing, paddingTop: 0 }}
      >
        <AppBrandingLockup settings={settings} background={false} />
        {body}
        <p className="rounded-lg border border-dashed border-border px-3 py-2 text-center text-[10px] font-bold leading-relaxed text-muted-foreground">
          TEST / SIMULATED TRANSACTION · NOT BANK CONFIRMED · NO ACTUAL BANK OR UPI TRANSFER WAS MADE
        </p>
        {extraSlot}
      </div>
    </div>
  );
}
