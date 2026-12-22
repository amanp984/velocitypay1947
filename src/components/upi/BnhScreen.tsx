/**
 * Customer-facing Balance & History screen, rendered from the admin-owned
 * B&H interface presets (`settings.bhInt`). Four independent layouts, full
 * styling and per-section visibility. Shows ALL transactions, newest first.
 *
 * Presentation only — no payment, history or transaction logic here.
 */
import { useMemo, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  Home,
  QrCode,
  Search,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { BankLogo } from "@/components/upi/BankLogo";
import { getBankByName } from "@/lib/banks";
import { getInitials } from "@/lib/initials";
import { formatINR, maskAccount, type MyAccount, type Transaction } from "@/lib/upi-store";
import { CREDIT_COLOR, DEBIT_COLOR, direction, directionSign, statusUi } from "@/lib/txn-status";
import { SHADOWS, fontFamily, type BhPreset, type BhStyle } from "@/lib/bnh-int";
import type { AppSettings } from "@/lib/app-settings";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { normalizeSizeLayout, scaleStyle, screenScale, useScreenScale } from "@/lib/size-layout";

const FILTERS = ["Sent", "Received", "Success", "Pending", "Processing", "Failed"] as const;

const ANIM: Record<BhPreset["style"]["animation"], string> = {
  none: "",
  fade: "animate-in fade-in duration-300",
  slide: "animate-in slide-in-from-bottom-2 duration-300",
  pop: "animate-in zoom-in-95 duration-300",
};

export function BnhScreen({
  settings,
  account,
  txns,
  previewMode = false,
}: {
  settings: AppSettings;
  account: MyAccount;
  txns: Transaction[];
  previewMode?: boolean;
}) {
  const cfg = settings.bhInt;
  const p = cfg.presets[cfg.active];
  const sl = normalizeSizeLayout(settings.sizeLayout);
  useScreenScale(sl, "bh", !previewMode);
  const st = scaleStyle(p.style, screenScale(sl, "bh"));
  const L = p.labels;
  const v = p.visibility;

  const router = useRouter();
  const [show, setShow] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState<string | null>(null);

  const list = useMemo(() => {
    const sorted = [...txns].sort((a, b) => b.createdAt - a.createdAt);
    return sorted.filter((t) => {
      if (q && !t.beneficiaryName.toLowerCase().includes(q.toLowerCase())) return false;
      if (active === "Sent" && t.type !== "sent") return false;
      if (active === "Received" && t.type !== "received") return false;
      if (active && ["Success", "Pending", "Processing", "Failed"].includes(active) && t.status !== active.toLowerCase())
        return false;
      return true;
    });
  }, [txns, q, active]);

  const avatarRadius = st.avatarShape === "circle" ? 999 : st.avatarShape === "rounded" ? 12 : 4;

  if (p.layout === "bh5" || p.layout === "bh6") {
    return (
      <DarkHistoryScreen
        variant={p.layout}
        preset={p}
        st={st}
        settings={settings}
        account={account}
        list={list}
        q={q}
        setQ={setQ}
        activeFilter={active}
        setActiveFilter={setActive}
        previewMode={previewMode}
        onBack={() => router.history.back()}
      />
    );
  }



  /* ── blocks ─────────────────────────────────────────────────────── */
  const balanceCard = v.balanceCard ? (
    <div
      style={{
        backgroundImage: `linear-gradient(135deg, ${st.balanceFrom}, ${st.balanceTo})`,
        color: st.balanceText,
        borderRadius: st.radius,
        padding: st.padding,
        boxShadow: SHADOWS[st.shadow],
        border: st.balanceFrom === st.balanceTo ? `1px solid ${st.mutedColor}33` : undefined,
        textAlign: st.align,
      }}
    >
      <div style={{ fontSize: st.bodySize - 1, opacity: 0.8 }}>{L.balanceLabel}</div>
      <div
        className="mt-1.5 flex items-center gap-3"
        style={{ justifyContent: st.align === "center" ? "center" : "flex-start" }}
      >
        <span className="min-w-0 truncate" style={{ fontSize: st.amountSize, fontWeight: 700, fontFamily: fontFamily(st.titleFont) }}>
          {show ? formatINR(account.balance) : "₹ ••••••"}
        </span>
        {v.eyeToggle && (
          <button onClick={() => setShow((s) => !s)} aria-label="Toggle balance visibility" style={{ opacity: 0.8 }}>
            {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        )}
      </div>
      {v.accountLine && (
        <div className="mt-3 min-w-0" style={{ fontSize: st.bodySize, opacity: 0.85 }}>
          <span className="block truncate">{account.bankName} • {maskAccount(account.accountNumber)}</span>
        </div>
      )}
      {v.quickTiles && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {L.quickTiles.split(",").filter(Boolean).map((raw) => {
            const t = raw.trim();
            const tileStyle: React.CSSProperties = {
              fontSize: st.bodySize - 2,
              fontWeight: 600,
              borderRadius: Math.min(st.radius, 14),
              backgroundColor: `${st.balanceText}22`,
            };
            if (/statement/i.test(t) && !previewMode) {
              return (
                <Link key={t} to="/statement" className="px-2 py-2 text-center" style={tileStyle}>
                  {t}
                </Link>
              );
            }
            return (
              <span key={t} className="px-2 py-2 text-center" style={tileStyle}>
                {t}
              </span>
            );
          })}
        </div>
      )}
    </div>
  ) : null;

  const manage = v.manageAccounts ? (
    <Link
      to="/manage-accounts"
      className="flex items-center gap-3"
      style={{
        backgroundColor: st.cardBg,
        color: st.textColor,
        border: `1px solid ${st.mutedColor}33`,
        borderRadius: st.radius,
        padding: st.padding * 0.75,
        boxShadow: SHADOWS[st.shadow],
      }}
      disabled={previewMode}
    >
      <Wallet className="h-5 w-5" style={{ color: st.accent }} />
      <span className="min-w-0 flex-1 truncate" style={{ fontSize: st.bodySize + 1, fontWeight: 600 }}>
        {L.manageAccounts}
      </span>
      <ArrowRight className="h-4 w-4" style={{ color: st.mutedColor }} />
    </Link>
  ) : null;

  const search = v.searchBar ? (
    <div
      className="flex items-center gap-2 px-3"
      style={{
        borderRadius: st.searchStyle === "rounded" ? 999 : Math.min(st.radius, 14),
        border: st.searchStyle === "filled" ? "none" : `1px solid ${st.mutedColor}55`,
        backgroundColor: st.searchStyle === "filled" ? `${st.mutedColor}22` : st.cardBg,
        paddingTop: 10,
        paddingBottom: 10,
      }}
    >
      <Search className="h-4 w-4" style={{ color: st.mutedColor }} />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={L.searchPlaceholder}
        className="w-full bg-transparent outline-none"
        style={{ color: st.textColor, fontSize: st.bodySize }}
      />
    </div>
  ) : null;

  const chips = v.filterChips ? (
    <div className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 no-scrollbar">
      {FILTERS.map((f) => {
        const on = active === f;
        return (
          <button
            key={f}
            onClick={() => setActive(on ? null : f)}
            className="shrink-0 px-3 py-1.5"
            style={{
              fontSize: st.bodySize - 1,
              fontWeight: 600,
              borderRadius: st.chipStyle === "pill" ? 999 : st.chipStyle === "soft" ? 12 : 4,
              backgroundColor: on ? st.accent : `${st.mutedColor}1f`,
              color: on ? "#fff" : st.mutedColor,
            }}
          >
            {f}
          </button>
        );
      })}
    </div>
  ) : null;

  const banner = v.banner && settings.banner.showOnBalance ? <PromoBanner config={settings.banner} /> : null;

  const rowFor = (t: Transaction, i: number) => {
    const dt = new Date(t.createdAt);
    const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
    const sui = statusUi(t.status);
    const bank = getBankByName(t.bankName);
    const credit = direction(t) === "credit";
    const sign = directionSign(t);

    const badge = v.statusBadge ? (
      st.badgeStyle === "dot" ? (
        <span className="inline-flex items-center gap-1" style={{ fontSize: st.bodySize - 3, color: sui.color }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: sui.color }} /> {sui.label}
        </span>
      ) : (
        <span
          style={{
            fontSize: st.bodySize - 3,
            fontWeight: 600,
            borderRadius: 999,
            padding: "2px 8px",
            display: "inline-block",
            ...(st.badgeStyle === "solid" ? { backgroundColor: sui.color, color: "#fff" } : {}),
            ...(st.badgeStyle === "soft" ? { backgroundColor: sui.tint, color: sui.color } : {}),
            ...(st.badgeStyle === "outline" ? { border: `1px solid ${sui.color}66`, color: sui.color } : {}),
          }}
        >
          {sui.label}
        </span>
      )
    ) : null;

    const inner = (
      <div className="flex w-full min-w-0 items-center gap-3">
        {v.avatar && (
          <span
            className="grid shrink-0 place-items-center"
            style={{
              height: 40,
              width: 40,
              borderRadius: avatarRadius,
              backgroundColor: `${st.accent}22`,
              color: st.accent,
              fontWeight: 600,
              fontSize: st.bodySize,
            }}
          >
            {getInitials(t.beneficiaryName)}
          </span>
        )}
        {v.bankLogo && bank && <BankLogo bank={bank} size="sm" />}
        <div className="min-w-0 flex-1 pr-2">
          <div className="truncate" style={{ fontSize: st.bodySize + 1, fontWeight: 600 }}>
            {t.beneficiaryName}
          </div>
          {v.dateTime && (
            <div style={{ fontSize: st.bodySize - 3, color: st.mutedColor }}>
              {date} · {time}
            </div>
          )}
          {v.utrLine && (
            <div className="truncate" style={{ fontSize: st.bodySize - 3, color: st.mutedColor }}>
              UTR {t.utr}
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          {v.amount && (
            <div
              className="tabular-nums"
              style={{ fontSize: st.bodySize + 2, fontWeight: 700, color: credit ? CREDIT_COLOR : DEBIT_COLOR }}
            >
              {sign}
              {formatINR(t.amount)}
            </div>
          )}
          {badge}
        </div>
      </div>
    );

    const cardish = st.listStyle === "cards";
    return (
      <Link
        key={t.id}
        to="/history/$txnId"
        params={{ txnId: t.id }}
        disabled={previewMode}
        className={ANIM[st.animation]}
        style={{
          display: "block",
          backgroundColor: st.cardBg,
          color: st.textColor,
          padding: cardish ? st.padding * 0.7 : `${st.rowGap}px ${st.padding * 0.7}px`,
          borderRadius: cardish ? st.radius : 0,
          boxShadow: cardish ? SHADOWS[st.shadow] : undefined,
          border: cardish ? `1px solid ${st.mutedColor}22` : undefined,
          borderTop: !cardish && i > 0 ? `1px solid ${st.mutedColor}22` : undefined,
          animationDelay: `${Math.min(i, 8) * 25}ms`,
        }}
      >
        {inner}
      </Link>
    );
  };

  let listBody: React.ReactNode;
  if (list.length === 0) {
    listBody = (
      <div
        className="p-6 text-center"
        style={{ color: st.mutedColor, fontSize: st.bodySize, border: `1px dashed ${st.mutedColor}55`, borderRadius: st.radius }}
      >
        {L.emptyText}
      </div>
    );
  } else if (st.listStyle === "cards") {
    listBody = <div className="grid gap-2">{list.map(rowFor)}</div>;
  } else if (st.listStyle === "timeline") {
    const groups = new Map<string, Transaction[]>();
    for (const t of list) {
      const k = new Date(t.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
      groups.set(k, [...(groups.get(k) ?? []), t]);
    }
    listBody = (
      <div className="space-y-4">
        {[...groups.entries()].map(([day, items]) => (
          <div key={day}>
            <div className="mb-1.5" style={{ fontSize: st.bodySize - 2, fontWeight: 700, color: st.mutedColor }}>
              {day}
            </div>
            <div>{items.map(rowFor)}</div>
          </div>
        ))}
      </div>
    );
  } else if (st.listStyle === "minimal") {
    listBody = <div>{list.map(rowFor)}</div>;
  } else {
    listBody = (
      <div style={{ borderRadius: st.radius, overflow: "hidden", border: `1px solid ${st.mutedColor}22` }}>
        {list.map(rowFor)}
      </div>
    );
  }

  const listBlock = (
    <div>
      {v.listTitle && (
        <h3
          className="mb-2"
          style={{ fontSize: st.titleSize - 2, fontWeight: 700, fontFamily: fontFamily(st.titleFont) }}
        >
          {L.listTitle}
        </h3>
      )}
      {listBody}
    </div>
  );

  const order: React.ReactNode[] = [];
  if (st.bannerPosition === "top") order.push(banner);
  order.push(balanceCard);
  if (st.bannerPosition === "belowBalance") order.push(banner);
  order.push(
    <p className="rounded-lg border border-dashed px-3 py-2 text-center text-[10px] font-bold" style={{ borderColor: `${st.mutedColor}44`, color: st.mutedColor }}>
      TEST / SIMULATED TRANSACTION RECORDS · NOT BANK CONFIRMED
    </p>,
  );
  order.push(manage, search, chips, listBlock);
  if (st.bannerPosition === "bottom") order.push(banner);

  return (
    <div
      className={`app-screen ${previewMode ? "app-screen-preview" : ""}`}
      style={{ backgroundColor: st.bg, color: st.textColor, fontFamily: fontFamily(st.bodyFont), minHeight: previewMode ? undefined : "100dvh" }}
    >
      <div className="mx-auto w-full max-w-full overflow-x-hidden" style={{ backgroundColor: st.bg }}>
        {v.header && (
          <div
            className="header-gap screen-pad pb-3 pt-safe"
            style={{ backgroundColor: st.headerBg, color: st.headerText }}
          >
            <AppBrandingLockup settings={settings} background={false} foregroundColor={st.headerText} className="mb-2" />
            <div className="flex min-w-0 items-center gap-2">
              {!previewMode && (
                <button onClick={() => router.history.back()} aria-label="Back" className="-ml-1 grid h-9 w-9 place-items-center rounded-full">
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <h1 className="min-w-0 truncate" style={{ fontSize: st.titleSize, fontWeight: 700, fontFamily: fontFamily(st.titleFont) }}>
                {L.pageTitle}
              </h1>
            </div>
          </div>
        )}
        <div
          className="screen-pad w-full max-w-full"
          style={{ display: "grid", gap: st.spacing, paddingBottom: `max(2.5rem, env(safe-area-inset-bottom))` }}
        >
          {order.map((node, i) => (node ? <div key={i} className="min-w-0">{node}</div> : null))}
        </div>
      </div>
    </div>
  );
}

/* ── Shared helpers for the dark history interfaces ─────────────────── */

function statusColor(st: BhStyle, status: Transaction["status"]): string {
  if (status === "failed") return st.failedColor;
  if (status === "pending") return st.pendingColor;
  if (status === "processing") return st.processingColor;
  return st.successColor;
}

function monthKey(ts: number) {
  return new Date(ts).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

function groupByMonth(list: Transaction[]) {
  const map = new Map<string, Transaction[]>();
  for (const t of list) map.set(monthKey(t.createdAt), [...(map.get(monthKey(t.createdAt)) ?? []), t]);
  return [...map.entries()];
}

function monthNet(items: Transaction[]) {
  return items.reduce((sum, t) => (direction(t) === "credit" ? sum + t.amount : sum - t.amount), 0);
}

/**
 * B&H INT 2 (dark transaction history) and B&H INT 3 (minimal dark history).
 * Both read the exact same transaction records as every other interface.
 */
function DarkHistoryScreen({
  variant,
  preset,
  st,
  settings,
  account,
  list,
  q,
  setQ,
  activeFilter,
  setActiveFilter,
  previewMode,
  onBack,
}: {
  variant: "bh5" | "bh6";
  preset: BhPreset;
  st: BhStyle;
  settings: AppSettings;
  account: MyAccount;
  list: Transaction[];
  q: string;
  setQ: (v: string) => void;
  activeFilter: string | null;
  setActiveFilter: (v: string | null) => void;
  previewMode: boolean;
  onBack: () => void;
}) {
  const L = preset.labels;
  const v = preset.visibility;
  const [tab, setTab] = useState(0);
  const groups = v.monthGroups ? groupByMonth(list) : [["", list] as [string, Transaction[]]];

  const row = (t: Transaction, i: number) => {
    const dt = new Date(t.createdAt);
    const date = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
    const sui = statusUi(t.status);
    const col = statusColor(st, t.status);
    const credit = direction(t) === "credit";
    const bank = getBankByName(t.bankName);
    const iconRadius = st.iconStyle === "square" ? 12 : 999;
    const Dir = credit ? ArrowDownLeft : ArrowUpRight;

    return (
      <Link
        key={t.id}
        to="/history/$txnId"
        params={{ txnId: t.id }}
        disabled={previewMode}
        className={ANIM[st.animation]}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: `${st.rowHeight}px ${st.padX}px`,
          backgroundColor: variant === "bh6" ? "transparent" : st.cardBg,
          borderRadius: variant === "bh6" ? 0 : st.radius,
          borderBottom: variant === "bh6" ? `1px solid ${st.mutedColor}1f` : undefined,
          color: st.textColor,
          animationDelay: `${Math.min(i, 8) * 25}ms`,
        }}
      >
        {v.directionIcon && (
          <span
            className="relative grid shrink-0 place-items-center"
            style={{
              height: 42,
              width: 42,
              borderRadius: iconRadius,
              backgroundColor: st.iconStyle === "plain" ? "transparent" : `${col}22`,
              border: st.iconStyle === "ring" ? `1.5px solid ${col}66` : undefined,
              color: col,
            }}
          >
            {v.bankLogo && bank && variant === "bh6" ? (
              <BankLogo bank={bank} size="sm" />
            ) : (
              <Dir className="h-5 w-5" />
            )}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate" style={{ fontSize: st.nameSize, fontWeight: 600 }}>
            {t.beneficiaryName}
          </div>
          {v.directionText && (
            <div className="truncate" style={{ fontSize: st.dateSize, color: st.mutedColor }}>
              {credit ? L.receivedText : L.sentText}
            </div>
          )}
          {v.dateTime && (
            <div className="truncate" style={{ fontSize: st.dateSize, color: st.mutedColor }}>
              {date} · {time}
            </div>
          )}
          {v.senderBank && (
            <div className="mt-1 flex min-w-0 items-center gap-1.5" style={{ fontSize: st.dateSize, color: st.mutedColor }}>
              {v.bankLogo && variant === "bh5" && bank && <BankLogo bank={bank} size="sm" />}
              <span className="truncate">
                {credit ? "Credited to" : "Debited from"} {account.bankName}
                {v.last4 ? ` ${maskAccount(account.accountNumber)}` : ""}
              </span>
            </div>
          )}
          {v.utrLine && (
            <div className="truncate" style={{ fontSize: st.dateSize, color: st.mutedColor }}>
              UTR {t.utr}
            </div>
          )}
          {v.txnIdLine && (
            <div className="truncate" style={{ fontSize: st.dateSize, color: st.mutedColor }}>
              App reference · {t.txnId}
            </div>
          )}
        </div>
        <div className="shrink-0 text-right">
          {v.amount && (
            <div
              className="tabular-nums"
              style={{ fontSize: st.nameSize + 1, fontWeight: 700, color: credit ? CREDIT_COLOR : DEBIT_COLOR }}
            >
              {directionSign(t)}
              {formatINR(t.amount)}
            </div>
          )}
          {v.statusBadge && (
            <div
              className="mt-1 inline-flex items-center gap-1"
              style={{ fontSize: st.statusSize, fontWeight: 600, color: col }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: col }} />
              {sui.label}
            </div>
          )}
        </div>
      </Link>
    );
  };

  const searchBar = v.searchBar ? (
    <div className="flex items-center gap-2">
      <div
        className="flex min-w-0 flex-1 items-center gap-2 px-3"
        style={{
          borderRadius: st.searchStyle === "rounded" ? 999 : Math.min(st.radius, 16),
          backgroundColor: st.searchStyle === "filled" ? `${st.mutedColor}1f` : st.cardBg,
          border: st.searchStyle === "outline" ? `1px solid ${st.mutedColor}55` : undefined,
          paddingTop: 11,
          paddingBottom: 11,
        }}
      >
        <Search className="h-4 w-4 shrink-0" style={{ color: st.mutedColor }} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={L.searchPlaceholder}
          className="w-full min-w-0 bg-transparent outline-none"
          style={{ color: st.textColor, fontSize: st.bodySize }}
        />
      </div>
      <span
        className="grid h-11 w-11 shrink-0 place-items-center"
        style={{ borderRadius: Math.min(st.radius, 16), backgroundColor: `${st.mutedColor}1f`, color: st.textColor }}
      >
        <SlidersHorizontal className="h-4 w-4" />
      </span>
    </div>
  ) : null;

  const chips = v.filterChips ? (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 no-scrollbar">
      {FILTERS.map((f) => {
        const on = activeFilter === f;
        return (
          <button
            key={f}
            onClick={() => setActiveFilter(on ? null : f)}
            className="shrink-0 px-3 py-1.5"
            style={{
              fontSize: st.bodySize - 1,
              fontWeight: 600,
              borderRadius: st.chipStyle === "pill" ? 999 : st.chipStyle === "soft" ? 12 : 4,
              backgroundColor: on ? st.accent : `${st.mutedColor}1f`,
              color: on ? "#fff" : st.mutedColor,
            }}
          >
            {f}
          </button>
        );
      })}
    </div>
  ) : null;

  const promo =
    v.banner && (st.bannerImage || L.bannerTitle) ? (
      <div
        className="overflow-hidden"
        style={{
          borderRadius: st.radius,
          backgroundColor: st.cardBg,
          border: `1px solid ${st.accent}44`,
        }}
      >
        {st.bannerImage && (
          <img src={st.bannerImage} alt="" className="w-full object-cover" style={{ maxHeight: 140 }} />
        )}
        <div style={{ padding: st.padding * 0.8 }}>
          <p style={{ fontSize: st.bodySize + 1, fontWeight: 700, color: st.accent }}>{L.bannerTitle}</p>
          <p className="mt-0.5" style={{ fontSize: st.bodySize - 1, color: st.mutedColor }}>
            {L.bannerSubtitle}
          </p>
        </div>
      </div>
    ) : null;

  const balance = v.balanceCard ? (
    <div
      style={{
        borderRadius: st.radius,
        backgroundColor: st.cardBg,
        border: `1px solid ${st.mutedColor}22`,
        padding: st.padding * 0.9,
      }}
    >
      <p style={{ fontSize: st.bodySize - 1, color: st.mutedColor }}>{L.balanceLabel}</p>
      <p className="tabular-nums" style={{ fontSize: st.amountSize, fontWeight: 800 }}>
        {formatINR(account.balance)}
      </p>
      {v.accountLine && (
        <p className="mt-1 truncate" style={{ fontSize: st.bodySize - 1, color: st.mutedColor }}>
          {account.bankName}
          {v.last4 ? ` • ${maskAccount(account.accountNumber)}` : ""}
        </p>
      )}
    </div>
  ) : null;

  const statements =
    v.statementsButton && !previewMode ? (
      <Link
        to="/statement"
        className="inline-flex items-center gap-2 px-4 py-2"
        style={{
          borderRadius: 999,
          border: `1px solid ${st.accent}66`,
          color: st.accent,
          fontSize: st.bodySize,
          fontWeight: 600,
        }}
      >
        <FileText className="h-4 w-4" /> {L.statementsLabel}
      </Link>
    ) : v.statementsButton ? (
      <span
        className="inline-flex items-center gap-2 px-4 py-2"
        style={{ borderRadius: 999, border: `1px solid ${st.accent}66`, color: st.accent, fontSize: st.bodySize, fontWeight: 600 }}
      >
        <FileText className="h-4 w-4" /> {L.statementsLabel}
      </span>
    ) : null;

  return (
    <div
      className={`app-screen ${previewMode ? "app-screen-preview" : ""}`}
      style={{
        backgroundColor: st.bg,
        color: st.textColor,
        fontFamily: fontFamily(st.bodyFont),
        minHeight: previewMode ? undefined : "100dvh",
      }}
    >
      <div className="mx-auto w-full max-w-full overflow-x-hidden">
        {v.header && (
          <div
            className="header-gap screen-pad pt-safe"
            style={{
              backgroundColor: st.headerBg,
              color: st.headerText,
              minHeight: st.headerHeight,
              paddingBottom: 10,
            }}
          >
            <AppBrandingLockup settings={settings} background={false} foregroundColor={st.headerText} className="mb-2" />
            {variant === "bh5" ? (
              <div className="flex min-w-0 items-center gap-2">
                {!previewMode && (
                  <button onClick={onBack} aria-label="Back" className="-ml-1 grid h-9 w-9 place-items-center rounded-full">
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                )}
                <h1
                  className="min-w-0 truncate"
                  style={{ fontSize: st.titleSize, fontWeight: 700, fontFamily: fontFamily(st.titleFont) }}
                >
                  {L.pageTitle}
                </h1>
              </div>
            ) : (
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <h1
                  className="min-w-0 truncate"
                  style={{ fontSize: st.titleSize, fontWeight: 800, fontFamily: fontFamily(st.titleFont) }}
                >
                  {L.pageTitle}
                </h1>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ color: st.mutedColor }}>
                  <HelpCircle className="h-5 w-5" />
                </span>
              </div>
            )}
          </div>
        )}

        <div
          className="screen-pad w-full max-w-full"
          style={{
            display: "grid",
            gap: st.spacing,
            paddingBottom: previewMode ? 24 : `calc(6rem + env(safe-area-inset-bottom))`,
          }}
        >
          {variant === "bh5" && promo}
          {variant === "bh6" && statements && <div>{statements}</div>}
          {balance}
          {variant === "bh6" && promo}

          {v.tabs && (
            <div
              className="flex gap-2 overflow-x-auto no-scrollbar"
              style={
                variant === "bh5"
                  ? { borderBottom: `1px solid ${st.mutedColor}22` }
                  : undefined
              }
            >
              {[L.tabPrimary, L.tabSecondary].filter(Boolean).map((label, i) => {
                const on = tab === i;
                return (
                  <button
                    key={label}
                    onClick={() => setTab(i)}
                    className="shrink-0 px-1 pb-2"
                    style={
                      variant === "bh5"
                        ? {
                            fontSize: st.bodySize + 1,
                            fontWeight: 600,
                            color: on ? st.accent : st.mutedColor,
                            borderBottom: `2px solid ${on ? st.accent : "transparent"}`,
                            marginRight: 12,
                          }
                        : {
                            fontSize: st.bodySize,
                            fontWeight: 600,
                            borderRadius: 999,
                            padding: "6px 14px",
                            backgroundColor: on ? `${st.accent}22` : `${st.mutedColor}14`,
                            color: on ? st.accent : st.mutedColor,
                          }
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {searchBar}
          {chips}
          <p className="rounded-lg border border-dashed px-3 py-2 text-center text-[10px] font-bold" style={{ borderColor: `${st.mutedColor}44`, color: st.mutedColor }}>
            TEST / SIMULATED TRANSACTION RECORDS · NOT BANK CONFIRMED
          </p>

          {list.length === 0 ? (
            <div
              className="p-6 text-center"
              style={{
                color: st.mutedColor,
                fontSize: st.bodySize,
                borderRadius: st.radius,
                border: `1px dashed ${st.mutedColor}44`,
              }}
            >
              {L.emptyText}
            </div>
          ) : (
            <div style={{ display: "grid", gap: st.spacing }}>
              {groups.map(([month, items]) => (
                <section key={month || "all"} className="min-w-0">
                  {month && (
                    <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
                      <span style={{ fontSize: st.bodySize + 1, fontWeight: 700, color: st.mutedColor }}>{month}</span>
                      {v.monthTotals && (
                        <span
                          className="tabular-nums shrink-0"
                          style={{ fontSize: st.bodySize, fontWeight: 700, color: monthNet(items) >= 0 ? CREDIT_COLOR : DEBIT_COLOR }}
                        >
                          {monthNet(items) >= 0 ? "+" : "-"}
                          {formatINR(Math.abs(monthNet(items)))}
                        </span>
                      )}
                    </div>
                  )}
                  <div
                    style={
                      variant === "bh5"
                        ? { display: "grid", gap: Math.max(6, st.padY * 0.6) }
                        : {
                            borderRadius: st.radius,
                            overflow: "hidden",
                            backgroundColor: st.cardBg,
                            border: `1px solid ${st.mutedColor}1f`,
                          }
                    }
                  >
                    {items.map(row)}
                  </div>
                </section>
              ))}
            </div>
          )}

          {settings.banner.showOnBalance && v.banner && variant === "bh5" && (
            <PromoBanner config={settings.banner} />
          )}
        </div>

        {!previewMode && (
          <nav
            className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-md items-center justify-around px-6"
            style={{
              backgroundColor: variant === "bh6" ? "transparent" : `${st.cardBg}f2`,
              borderTop: variant === "bh6" ? undefined : `1px solid ${st.mutedColor}22`,
              paddingTop: 10,
              paddingBottom: `calc(10px + env(safe-area-inset-bottom))`,
              backdropFilter: "blur(10px)",
            }}
          >
            <Link to="/" className="flex flex-col items-center gap-1" style={{ color: st.mutedColor, fontSize: st.statusSize + 1 }}>
              <Home className="h-5 w-5" /> Home
            </Link>
            <Link
              to="/scan"
              className="grid place-items-center"
              style={{
                height: 54,
                width: 54,
                borderRadius: 999,
                backgroundColor: st.accent,
                color: "#fff",
                marginTop: -22,
                boxShadow: `0 10px 24px -10px ${st.accent}`,
              }}
              aria-label="Scan QR"
            >
              <QrCode className="h-6 w-6" />
            </Link>
            <Link
              to="/balance"
              className="flex flex-col items-center gap-1"
              style={{ color: st.accent, fontSize: st.statusSize + 1 }}
            >
              <Wallet className="h-5 w-5" /> History
            </Link>
          </nav>
        )}
      </div>
    </div>
  );
}
