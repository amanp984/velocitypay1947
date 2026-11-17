/**
 * Customer-facing Home screen renderer. Driven entirely by the admin-owned
 * HomeConfig (groups, items, labels, icons, order, visibility) plus the
 * HOME INT preset (which of the six interfaces is active + its style knobs).
 * Presentation only — every preset consumes the same data and routes.
 */
import { Link } from "@tanstack/react-router";
import { Search, Bell, QrCode, ChevronRight, ArrowUpRight } from "lucide-react";
import { type AppSettings } from "@/lib/app-settings";
import { iconFor, type HomeConfig, type HomeGroup, type HomeItem } from "@/lib/home-config";
import { normalizeSizeLayout, useScreenScale } from "@/lib/size-layout";
import { homeIntVars, normalizeHomeInt, type HomeIntKey } from "@/lib/home-int";
import { PurePhoneHome } from "@/components/upi/PurePhoneHome";
import { PhonePeHome } from "@/components/upi/PhonePeInterface";

/** Exported so the admin Home designer can render a live preview. */
export function HomeScreenRenderer({
  settings: s,
  previewMode = false,
  intOverride,
}: {
  settings: AppSettings;
  previewMode?: boolean;
  intOverride?: HomeIntKey;
}) {
  useScreenScale(normalizeSizeLayout(s.sizeLayout), "home", !previewMode);
  const cfg = s.homeConfig;
  const groups = cfg.groups.filter((g) => g.enabled);
  const homeInt = normalizeHomeInt(s.homeInt);
  const active = intOverride ?? homeInt.active;
  const style = homeInt.presets[active];

  const brandFirst = s.appName.slice(0, Math.ceil(s.appName.length / 2));
  const brandRest = s.appName.slice(Math.ceil(s.appName.length / 2));

  const chips = cfg.showPromoChips ? cfg.promoChips : [];

  if (s.uiPreset === "pure-phone-style") {
    return <PurePhoneHome settings={s} previewMode={previewMode} />;
  }

  if (s.uiPreset === "phone-pe" && s.phonePeConfig.enabled) {
    return <PhonePeHome settings={s} previewMode={previewMode} />;
  }

  if (s.uiPreset === "naaavii" && !previewMode) {
    return <NaaaviiHome settings={s} groups={groups} chips={chips} />;
  }

  return (
    <div className={`w-full bg-muted/40 flex justify-center ${previewMode ? "" : "min-h-screen"}`}>
      <div
        className={`app-screen home-int relative w-full max-w-md ${previewMode ? "pb-8" : "min-h-screen pb-32"}`}
        style={homeIntVars(style)}
      >
        <HomeHeader
          cfg={cfg}
          appLogoUrl={s.appLogoUrl}
          brandFirst={brandFirst}
          brandRest={brandRest}
          compact={active === "int2" || active === "int3" || active === "int4"}
        />

        {active === "int1" && (
          <>
            {cfg.layout === "interface1" && <Interface1 groups={groups} />}
            {cfg.layout === "interface2" && <Interface2 groups={groups} />}
            {cfg.layout === "interface3" && <Interface3 groups={groups} />}
            {cfg.layout === "interface4" && <Interface4 groups={groups} />}
            <PromoChips chips={chips} />
          </>
        )}
        {active === "bhim" && <IntListDashboard groups={groups} chips={chips} />}
        {active === "pop" && <IntPremium groups={groups} chips={chips} />}
        {active === "int2" && <IntModernCards groups={groups} chips={chips} />}
        {active === "int3" && <IntMinimal groups={groups} chips={chips} />}
        {active === "int4" && <IntCompact groups={groups} chips={chips} />}
        {active === "int5" && <IntPremium groups={groups} chips={chips} />}
        {active === "int6" && <IntListDashboard groups={groups} chips={chips} />}

        {!previewMode && active !== "int3" && <ScanFab naaavii={s.uiPreset === "naaavii"} />}
        {!previewMode && active === "int3" && (
          <Link
            to="/scan"
            className={`fixed left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-[0.85em] font-semibold ${s.uiPreset === "naaavii" ? "bottom-24" : "bottom-5"}`}
            style={{ borderColor: "var(--h-border)", background: "var(--h-card)", color: "var(--h-primary)" }}
          >
            <QrCode style={{ height: "var(--h-icon-size)", width: "var(--h-icon-size)" }} />
            Scan QR
          </Link>
        )}
      </div>
    </div>
  );
}

function ScanFab({ naaavii = false }: { naaavii?: boolean }) {
  return (
    <Link
      to="/scan"
      className={`fixed left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-primary-foreground font-semibold text-base ${naaavii ? "bottom-24" : "bottom-6"}`}
      style={{
        background: "linear-gradient(180deg, var(--h-primary), color-mix(in oklab, var(--h-primary) 80%, black))",
        boxShadow: "var(--shadow-fab)",
      }}
    >
      <QrCode className="h-5 w-5" />
      Scan QR
    </Link>
  );
}

function NaaaviiHome({ settings, groups, chips }: { settings: AppSettings; groups: HomeGroup[]; chips: string[] }) {
  return (
    <div className="min-h-screen w-full bg-muted/40 text-foreground flex justify-center">
      <div className="app-screen naaavii-page min-h-screen w-full max-w-md bg-background pb-28">
        <header className="flex items-center justify-between gap-3 px-5 pb-4 pt-6">
          <div className="flex min-w-0 items-center gap-3">
            {settings.appLogoUrl ? <img src={settings.appLogoUrl} alt="" className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary font-bold">{settings.shortName.slice(0, 2)}</span>}
            <div className="min-w-0"><p className="truncate text-lg font-bold">{settings.appName}</p><p className="text-xs text-muted-foreground">UPI payments · demo</p></div>
          </div>
          <Link to="/history" aria-label="Transaction history" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><Bell className="h-5 w-5" /></Link>
        </header>
        <div className="mx-5 rounded-[var(--radius-card)] bg-primary p-5 text-primary-foreground">
          <p className="text-sm font-medium text-primary-foreground/80">Available balance</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">₹ ••••••</p>
          <p className="mt-2 text-xs text-primary-foreground/80">Demo balance · no actual bank balance</p>
        </div>
        <div className="mx-5 mt-4 grid grid-cols-4 gap-2">
          {[
            { label: "Scan & Pay", to: "/scan", icon: QrCode },
            { label: "Pay anyone", to: "/pay-anyone", icon: ArrowUpRight },
            { label: "Recharge", to: "/recharge", icon: Search },
            { label: "History", to: "/history", icon: Bell },
          ].map(({ label, to, icon: Icon }) => <Link key={label} to={to} className="naaavii-transition flex min-w-0 flex-col items-center gap-2 rounded-[var(--radius-card)] bg-muted/60 p-3 text-center hover:bg-primary/10">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-background text-primary"><Icon className="h-5 w-5" /></span><span className="text-[11px] font-semibold leading-tight">{label}</span>
          </Link>)}
        </div>
        {groups.map((group) => {
          const items = group.items.filter((item) => item.enabled);
          if (!items.length) return null;
          return <section key={group.id} className="mt-6 px-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-base font-bold">{group.label}</h2>{group.actionLabel && group.actionTo && <Link to={group.actionTo} className="text-sm font-semibold text-primary">{group.actionLabel}</Link>}</div>
            <div className="divide-y divide-border rounded-[var(--radius-card)] border border-border bg-card px-4">
              {items.map((item) => {
                const Icon = iconFor(item.icon);
                return <Link key={item.id} to={item.to} className="naaavii-transition flex items-center gap-3 py-3.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span><span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>;
              })}
            </div>
          </section>;
        })}
        {chips.length > 0 && <div className="mt-6 flex gap-2 overflow-x-auto px-5 no-scrollbar">{chips.map((chip) => <span key={chip} className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground">{chip}</span>)}</div>}
        <p className="px-5 pb-4 pt-6 text-center text-[11px] text-muted-foreground">Simulated demo · no actual bank transfers</p>
      </div>
    </div>
  );
}

function HomeHeader({
  cfg,
  appLogoUrl,
  brandFirst,
  brandRest,
  compact = false,
}: {
  cfg: HomeConfig;
  appLogoUrl: string;
  brandFirst: string;
  brandRest: string;
  compact?: boolean;
}) {
  return (
    <header
      className={`header-gap relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 ${
        compact ? "pt-3 pb-2" : "pt-5 pb-4"
      }`}
      style={{ marginBottom: "var(--h-header-space)" }}
    >
      <Link to="/" aria-label="Profile" className="relative z-10 flex min-w-0 items-center gap-2.5">
        <span
          className={`${compact ? "h-9 w-9" : "h-10 w-10"} shrink-0 rounded-full ring-2 ring-background shadow-card grid place-items-center text-primary-foreground font-semibold`}
          style={{ background: "linear-gradient(135deg, var(--h-primary), var(--h-secondary))" }}
        >
          {(cfg.userName || "U").trim().charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-[10px] text-muted-foreground">{cfg.greeting}</span>
          <span className="block text-sm font-semibold truncate">{cfg.userName}</span>
        </span>
      </Link>
      <h1 className="justify-self-center shrink-0 font-display text-[15px] font-extrabold tracking-tight flex items-center gap-1.5">
        {appLogoUrl && <img src={appLogoUrl} alt="" className="h-5 w-5 rounded object-contain" />}
        <span>
          <span style={{ color: "var(--h-primary)" }}>{brandFirst}</span>
          <span style={{ color: "var(--h-secondary)" }}>{brandRest}</span>
        </span>
      </h1>
      <div className="relative z-10 flex items-center justify-end gap-0.5">
        {cfg.showHeaderSearch && (
          <button aria-label="Search" className="h-10 w-10 grid place-items-center rounded-full hover:bg-muted">
            <Search className="h-5 w-5" />
          </button>
        )}
        {cfg.showHeaderBell && (
          <button aria-label="Notifications" className="h-10 w-10 grid place-items-center rounded-full hover:bg-muted">
            <Bell className="h-5 w-5" />
          </button>
        )}
      </div>
    </header>
  );
}

function PromoChips({ chips }: { chips: string[] }) {
  if (!chips.length) return null;
  return (
    <div className="px-5 mt-5 flex gap-3 overflow-x-auto no-scrollbar pb-2">
      {chips.map((t) => (
        <span
          key={t}
          className="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-medium shadow-card"
        >
          {t}
        </span>
      ))}
    </div>
  );
}

/* ── Layout 1: original 4-column grid ───────────────────────────────── */
function Interface1({ groups }: { groups: HomeGroup[] }) {
  return (
    <>
      {groups.map((g, idx) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        if (idx === 0) {
          return (
            <section key={g.id} className="px-5">
              <h2 className="text-[22px] font-bold tracking-tight mb-4">{g.label}</h2>
              <div className="grid grid-cols-4 gap-3">
                {items.map((it) => (
                  <ActionTile key={it.id} item={it} />
                ))}
              </div>
            </section>
          );
        }
        return (
          <SectionCard key={g.id} title={g.label} actionLabel={g.actionLabel} actionTo={g.actionTo}>
            <div className="grid grid-cols-4 gap-3">
              {items.map((it) => (
                <FlatTile key={it.id} item={it} />
              ))}
            </div>
          </SectionCard>
        );
      })}
    </>
  );
}

/* ── Layout 2: PhonePe style — gradient hero + 3-col big tiles ──────── */
function Interface2({ groups }: { groups: HomeGroup[] }) {
  return (
    <>
      {groups.map((g, idx) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        return (
          <section key={g.id} className={idx === 0 ? "mx-4 mt-4" : "mx-4 mt-5"}>
            <div
              className={`rounded-3xl p-5 ${
                idx === 0
                  ? "text-primary-foreground shadow-card"
                  : "border border-border bg-card shadow-card"
              }`}
              style={
                idx === 0
                  ? {
                      background:
                        "linear-gradient(135deg, var(--h-primary), color-mix(in oklab, var(--h-primary) 60%, black))",
                    }
                  : undefined
              }
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className={`text-lg font-bold ${idx === 0 ? "" : "tracking-tight"}`}>{g.label}</h3>
                {g.actionLabel && g.actionTo && (
                  <Link to={g.actionTo} className={`text-sm font-semibold ${idx === 0 ? "text-primary-foreground/90" : "text-bank"}`}>
                    {g.actionLabel}
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                {items.map((it) => (
                  <BigTile key={it.id} item={it} onDark={idx === 0} />
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}

/* ── Layout 3: Navi style — vertical list rows ──────────────────────── */
function Interface3({ groups }: { groups: HomeGroup[] }) {
  return (
    <>
      {groups.map((g) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        return (
          <section key={g.id} className="mx-4 mt-5">
            <h3 className="mb-2 px-1 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              {g.label}
            </h3>
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              {items.map((it, i) => {
                const Icon = iconFor(it.icon);
                return (
                  <Link
                    key={it.id}
                    to={it.to}
                    className={`flex items-center gap-3 px-4 py-3.5 hover:bg-muted/60 ${
                      i > 0 ? "border-t border-border" : ""
                    }`}
                  >
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="flex-1 text-sm font-medium">{it.label}</span>
                    <span className="text-muted-foreground">›</span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

/* ── Layout 4: Custom — single continuous 2-col flow ────────────────── */
function Interface4({ groups }: { groups: HomeGroup[] }) {
  return (
    <>
      {groups.map((g) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        return (
          <section key={g.id} className="px-5 mt-5">
            <h3 className="mb-3 text-base font-bold tracking-tight">{g.label}</h3>
            <div className="grid grid-cols-2 gap-3">
              {items.map((it) => {
                const Icon = iconFor(it.icon);
                return (
                  <Link
                    key={it.id}
                    to={it.to}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-card"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 text-sm font-medium leading-tight">{it.label}</span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

/* ══════════════ HOME INT presets 2–6 (new layouts) ══════════════════ */

const surface: React.CSSProperties = {
  background: "var(--h-card)",
  borderColor: "var(--h-border)",
  borderRadius: "var(--h-radius)",
};

function ItemIcon({ item, tone = "soft", size }: { item: HomeItem; tone?: "soft" | "solid" | "plain"; size?: number }) {
  const Icon = iconFor(item.icon);
  const box = size ? `${size}px` : "var(--h-qa)";
  if (tone === "plain") {
    return <Icon style={{ height: "var(--h-icon-size)", width: "var(--h-icon-size)", color: "var(--h-icon)" }} />;
  }
  return (
    <span
      className="grid shrink-0 place-items-center"
      style={{
        height: box,
        width: box,
        borderRadius: tone === "solid" ? "999px" : "calc(var(--h-radius) * 0.6)",
        background: tone === "solid" ? "var(--h-primary)" : "color-mix(in oklab, var(--h-primary) 12%, transparent)",
        color: tone === "solid" ? "var(--primary-foreground)" : "var(--h-icon)",
      }}
    >
      <Icon style={{ height: "var(--h-icon-size)", width: "var(--h-icon-size)" }} />
    </span>
  );
}

function BalanceCard({ label = "Available balance", value = "₹ ••••••" }: { label?: string; value?: string }) {
  return (
    <div
      className="px-5 py-4 text-primary-foreground shadow-card"
      style={{
        borderRadius: "var(--h-radius)",
        background: "linear-gradient(135deg, var(--h-primary), color-mix(in oklab, var(--h-secondary) 70%, black))",
      }}
    >
      <p className="text-[0.72em] uppercase tracking-wider opacity-80">{label}</p>
      <p className="mt-1 text-[1.6em] font-extrabold tracking-tight">{value}</p>
      <Link
        to="/balance"
        className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1.5 text-[0.75em] font-semibold"
      >
        Check balance <ChevronRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function ChipRow({ chips, height }: { chips: string[]; height?: boolean }) {
  if (!chips.length) return null;
  return (
    <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-2" style={{ marginTop: "var(--h-section)" }}>
      {chips.map((t) => (
        <span
          key={t}
          className="grid shrink-0 place-items-center border px-5 text-[0.8em] font-semibold shadow-card"
          style={{
            ...surface,
            borderWidth: 1,
            minWidth: "62%",
            height: height ? "var(--h-banner)" : undefined,
            paddingTop: height ? undefined : "0.75rem",
            paddingBottom: height ? undefined : "0.75rem",
          }}
        >
          {t}
        </span>
      ))}
    </div>
  );
}

/* ── INT 2: Modern card dashboard ───────────────────────────────────── */
function IntModernCards({ groups, chips }: { groups: HomeGroup[]; chips: string[] }) {
  return (
    <div className="px-4" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: "var(--h-section)" }}>
      <BalanceCard />
      {groups.map((g, gi) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        return (
          <section key={g.id} className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[1.05em] font-bold tracking-tight">{g.label}</h3>
              {g.actionLabel && g.actionTo && (
                <Link to={g.actionTo} className="text-[0.8em] font-semibold" style={{ color: "var(--h-accent)" }}>
                  {g.actionLabel}
                </Link>
              )}
            </div>
            {gi === 0 ? (
              <div className="grid grid-cols-2" style={{ gap: "var(--h-gap)" }}>
                {items.map((it) => (
                  <Link
                    key={it.id}
                    to={it.to}
                    className="flex flex-col gap-2 border p-3 shadow-card"
                    style={{ ...surface, borderWidth: 1 }}
                  >
                    <ItemIcon item={it} />
                    <span className="text-[0.85em] font-semibold leading-tight">{it.label}</span>
                  </Link>
                ))}
              </div>
            ) : gi === 1 ? (
              <div style={{ display: "grid", gap: "var(--h-gap)" }}>
                {items.map((it) => (
                  <Link
                    key={it.id}
                    to={it.to}
                    className="flex items-center gap-3 border p-3 shadow-card"
                    style={{ ...surface, borderWidth: 1 }}
                  >
                    <ItemIcon item={it} size={40} />
                    <span className="min-w-0 flex-1 truncate text-[0.88em] font-medium">{it.label}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex overflow-x-auto no-scrollbar pb-1" style={{ gap: "var(--h-gap)" }}>
                {items.map((it) => (
                  <Link
                    key={it.id}
                    to={it.to}
                    className="flex w-[7.5rem] shrink-0 flex-col items-center gap-2 border p-3 shadow-card"
                    style={{ ...surface, borderWidth: 1 }}
                  >
                    <ItemIcon item={it} tone="solid" />
                    <span className="text-center text-[0.78em] font-medium leading-tight">{it.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        );
      })}
      <ChipRow chips={chips} />
    </div>
  );
}

/* ── INT 3: Minimal banking UI ──────────────────────────────────────── */
function IntMinimal({ groups, chips }: { groups: HomeGroup[]; chips: string[] }) {
  return (
    <div className="px-5 pb-16" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: "var(--h-section)" }}>
      {groups.map((g, gi) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        return (
          <section key={g.id} className="min-w-0">
            <h2
              className={gi === 0 ? "mb-4 text-[1.5em] font-semibold tracking-tight" : "mb-3 text-[0.78em] font-semibold uppercase tracking-[0.14em] text-muted-foreground"}
            >
              {g.label}
            </h2>
            <div style={{ display: "grid", gap: "var(--h-gap)" }}>
              {items.map((it) => (
                <Link
                  key={it.id}
                  to={it.to}
                  className="flex items-center gap-3 border px-3 py-3"
                  style={{ ...surface, background: "transparent", borderWidth: 1 }}
                >
                  <ItemIcon item={it} tone="plain" />
                  <span className="min-w-0 flex-1 truncate text-[0.9em]">{it.label}</span>
                  <ChevronRight className="h-4 w-4 opacity-40" />
                </Link>
              ))}
            </div>
            <div className="mt-5 h-px w-full" style={{ background: "var(--h-border)" }} />
          </section>
        );
      })}
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {chips.map((t) => (
            <span
              key={t}
              className="rounded-full border px-3 py-1.5 text-[0.75em]"
              style={{ borderColor: "var(--h-border)", color: "var(--h-primary)" }}
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── INT 4: Compact finance dashboard ───────────────────────────────── */
function IntCompact({ groups, chips }: { groups: HomeGroup[]; chips: string[] }) {
  return (
    <div className="px-3" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: "var(--h-section)" }}>
      <BalanceCard label="Account balance" />
      {groups.map((g) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        return (
          <section key={g.id} className="min-w-0">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <h3 className="text-[0.86em] font-bold uppercase tracking-wide">{g.label}</h3>
              {g.actionLabel && g.actionTo && (
                <Link to={g.actionTo} className="text-[0.72em] font-semibold" style={{ color: "var(--h-accent)" }}>
                  {g.actionLabel}
                </Link>
              )}
            </div>
            <div
              className="grid grid-cols-3 border p-2"
              style={{ ...surface, borderWidth: 1, gap: "var(--h-gap)" }}
            >
              {items.map((it) => (
                <Link key={it.id} to={it.to} className="flex flex-col items-center gap-1.5 py-1.5">
                  <ItemIcon item={it} />
                  <span className="text-center text-[0.68em] font-medium leading-tight">{it.label}</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      {chips.length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {chips.map((t) => (
            <span
              key={t}
              className="shrink-0 border px-3 py-2 text-[0.7em] font-medium"
              style={{ ...surface, borderWidth: 1 }}
            >
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── INT 5: Premium rounded UI ──────────────────────────────────────── */
function IntPremium({ groups, chips }: { groups: HomeGroup[]; chips: string[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: "var(--h-section)" }}>
      <div className="px-4">
        <div
          className="px-6 py-7 text-primary-foreground"
          style={{
            borderRadius: "var(--h-radius)",
            background:
              "linear-gradient(150deg, var(--h-primary), color-mix(in oklab, var(--h-secondary) 65%, black))",
            boxShadow: "0 24px 50px -24px color-mix(in oklab, var(--h-primary) 70%, transparent)",
          }}
        >
          <p className="text-[0.75em] uppercase tracking-[0.2em] opacity-80">Total balance</p>
          <p className="mt-2 text-[2em] font-black tracking-tight">₹ ••••••</p>
          <div className="mt-4 flex gap-2">
            <Link to="/balance" className="rounded-full bg-white/20 px-4 py-2 text-[0.78em] font-semibold">
              Balance
            </Link>
            <Link to="/pay-anyone" className="rounded-full bg-white/20 px-4 py-2 text-[0.78em] font-semibold">
              Send money
            </Link>
          </div>
        </div>
      </div>

      {groups.map((g, gi) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        return (
          <section key={g.id} className="px-4">
            <h2 className="mb-3 text-[1.3em] font-extrabold tracking-tight">{g.label}</h2>
            {gi === 0 ? (
              <div className="grid grid-cols-3" style={{ gap: "var(--h-gap)" }}>
                {items.map((it) => (
                  <Link
                    key={it.id}
                    to={it.to}
                    className="flex flex-col items-center gap-2 p-3"
                    style={{
                      borderRadius: "var(--h-radius)",
                      background: "color-mix(in oklab, var(--h-primary) 8%, var(--h-card))",
                      boxShadow: "0 12px 26px -20px color-mix(in oklab, var(--h-primary) 80%, transparent)",
                    }}
                  >
                    <ItemIcon item={it} tone="solid" />
                    <span className="text-center text-[0.75em] font-semibold leading-tight">{it.label}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex overflow-x-auto no-scrollbar pb-1" style={{ gap: "var(--h-gap)" }}>
                {items.map((it) => (
                  <Link
                    key={it.id}
                    to={it.to}
                    className="flex w-[8.5rem] shrink-0 flex-col justify-between p-4"
                    style={{
                      borderRadius: "var(--h-radius)",
                      minHeight: "var(--h-banner)",
                      background:
                        "linear-gradient(140deg, color-mix(in oklab, var(--h-accent) 18%, var(--h-card)), var(--h-card))",
                      boxShadow: "0 14px 30px -22px color-mix(in oklab, var(--h-accent) 90%, transparent)",
                    }}
                  >
                    <ItemIcon item={it} tone="soft" size={38} />
                    <span className="mt-3 text-[0.8em] font-semibold leading-tight">{it.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        );
      })}
      <ChipRow chips={chips} height />
    </div>
  );
}

/* ── INT 6: List + dashboard hybrid ─────────────────────────────────── */
const ITEM_DESCRIPTIONS: Record<string, string> = {
  scan: "Pay any merchant or person instantly",
  payany: "Send to a mobile number or UPI ID",
  tobank: "Transfer to any bank or your own account",
  manage: "Add, remove and check linked accounts",
  balance: "See balance and all transactions",
};

function IntListDashboard({ groups, chips }: { groups: HomeGroup[]; chips: string[] }) {
  return (
    <div className="px-4" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: "var(--h-section)" }}>
      <div
        className="flex items-center justify-between border p-4 shadow-card"
        style={{ ...surface, borderWidth: 1 }}
      >
        <div className="min-w-0">
          <p className="text-[1.05em] font-bold tracking-tight">Quick Pay</p>
          <p className="text-[0.75em] text-muted-foreground">Scan, pay or transfer in one tap</p>
        </div>
        <Link
          to="/scan"
          className="grid shrink-0 place-items-center text-primary-foreground"
          style={{ height: "var(--h-qa)", width: "var(--h-qa)", borderRadius: "999px", background: "var(--h-primary)" }}
        >
          <QrCode style={{ height: "var(--h-icon-size)", width: "var(--h-icon-size)" }} />
        </Link>
      </div>

      {groups.map((g, gi) => {
        const items = g.items.filter((i) => i.enabled);
        if (!items.length) return null;
        return (
          <section key={g.id} className="min-w-0">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[0.8em] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {g.label}
              </h3>
              {g.actionLabel && g.actionTo && (
                <Link to={g.actionTo} className="text-[0.75em] font-semibold" style={{ color: "var(--h-accent)" }}>
                  {g.actionLabel}
                </Link>
              )}
            </div>
            {gi === 0 ? (
              <div className="overflow-hidden border shadow-card" style={{ ...surface, borderWidth: 1 }}>
                {items.map((it, i) => (
                  <Link
                    key={it.id}
                    to={it.to}
                    className="flex items-center gap-3 px-3 py-3"
                    style={i > 0 ? { borderTop: "1px solid var(--h-border)" } : undefined}
                  >
                    <ItemIcon item={it} size={42} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9em] font-semibold">{it.label}</span>
                      <span className="block truncate text-[0.72em] text-muted-foreground">
                        {ITEM_DESCRIPTIONS[it.id] ?? "Tap to continue"}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="flex overflow-x-auto no-scrollbar pb-1" style={{ gap: "var(--h-gap)" }}>
                {items.map((it) => (
                  <Link
                    key={it.id}
                    to={it.to}
                    className="flex shrink-0 items-center gap-2 border px-3 py-2.5 shadow-card"
                    style={{ ...surface, borderWidth: 1 }}
                  >
                    <ItemIcon item={it} size={34} />
                    <span className="text-[0.78em] font-medium">{it.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {chips.length > 0 && (
        <section>
          <h3 className="mb-2 text-[0.8em] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Promotions
          </h3>
          <div className="flex overflow-x-auto no-scrollbar pb-1" style={{ gap: "var(--h-gap)" }}>
            {chips.map((t) => (
              <span
                key={t}
                className="grid shrink-0 place-items-center border px-5 text-[0.8em] font-semibold"
                style={{ ...surface, borderWidth: 1, minWidth: "60%", height: "var(--h-banner)" }}
              >
                {t}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ── shared tiles (INT 1) ───────────────────────────────────────────── */
function ActionTile({ item }: { item: HomeItem }) {
  const Icon = iconFor(item.icon);
  return (
    <Link to={item.to} className="flex flex-col items-center gap-2 group">
      <span className="h-14 w-14 rounded-full bg-bank text-bank-foreground grid place-items-center shadow-card group-active:scale-95 transition-transform">
        <Icon className="h-6 w-6" />
      </span>
      <span className="text-[12px] leading-tight text-center font-medium text-foreground/80 max-w-[72px]">
        {item.label}
      </span>
    </Link>
  );
}

function FlatTile({ item }: { item: HomeItem }) {
  const Icon = iconFor(item.icon);
  return (
    <Link to={item.to} className="flex flex-col items-center gap-2 group">
      <span className="h-12 w-12 grid place-items-center">
        <Icon className="h-6 w-6 text-bank" />
      </span>
      <span className="text-[12px] leading-tight text-center text-foreground/80 max-w-[80px]">
        {item.label}
      </span>
    </Link>
  );
}

function BigTile({ item, onDark }: { item: HomeItem; onDark: boolean }) {
  const Icon = iconFor(item.icon);
  return (
    <Link
      to={item.to}
      className={`flex flex-col items-center gap-2 rounded-2xl p-3 ${
        onDark ? "bg-white/10 hover:bg-white/15" : "bg-muted/50 hover:bg-muted"
      }`}
    >
      <span className={`grid h-12 w-12 place-items-center rounded-full ${onDark ? "bg-white/20 text-primary-foreground" : "bg-primary/10 text-primary"}`}>
        <Icon className="h-6 w-6" />
      </span>
      <span className={`text-[12px] leading-tight text-center font-medium ${onDark ? "text-primary-foreground" : "text-foreground/80"}`}>
        {item.label}
      </span>
    </Link>
  );
}

function SectionCard({
  title,
  actionLabel,
  actionTo,
  children,
}: {
  title: string;
  actionLabel?: string;
  actionTo?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-4 mt-5 rounded-3xl bg-card shadow-card border border-border/60 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-[20px] font-bold tracking-tight">{title}</h3>
        {actionLabel && actionTo && (
          <Link to={actionTo} className="text-sm font-semibold text-bank">
            {actionLabel}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
