/**
 * Customer-facing Balance & History screen, rendered from the admin-owned
 * B&H interface presets (`settings.bhInt`). Four independent layouts, full
 * styling and per-section visibility. Shows ALL transactions, newest first.
 *
 * Presentation only — no payment, history or transaction logic here.
 */
import { useMemo, useState } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Search, Wallet } from "lucide-react";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { BankLogo } from "@/components/upi/BankLogo";
import { getBankByName } from "@/lib/banks";
import { getInitials } from "@/lib/initials";
import { formatINR, maskAccount, type MyAccount, type Transaction } from "@/lib/upi-store";
import { CREDIT_COLOR, DEBIT_COLOR, direction, directionSign, statusUi } from "@/lib/txn-status";
import { SHADOWS, fontFamily, type BhPreset } from "@/lib/bnh-int";
import type { AppSettings } from "@/lib/app-settings";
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
        activeFilter={activeF}
        setActiveFilter={setActiveF}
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
  order.push(manage, search, chips, listBlock);
  if (st.bannerPosition === "bottom") order.push(banner);

  return (
    <div
      className="app-screen"
      style={{ backgroundColor: st.bg, color: st.textColor, fontFamily: fontFamily(st.bodyFont), minHeight: previewMode ? undefined : "100dvh" }}
    >
      <div className="mx-auto w-full max-w-full overflow-x-hidden" style={{ backgroundColor: st.bg }}>
        {v.header && (
          <div
            className="header-gap screen-pad pb-3 pt-safe"
            style={{ backgroundColor: st.headerBg, color: st.headerText }}
          >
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
