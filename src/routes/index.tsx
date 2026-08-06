import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Bell, QrCode } from "lucide-react";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { iconFor, type HomeConfig, type HomeGroup, type HomeItem } from "@/lib/home-config";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PayFlow — UPI Payments" },
      { name: "description", content: "Send money, pay bills and manage beneficiaries." },
    ],
  }),
  component: Home,
});

function Home() {
  const s = useAppSettings();
  return <HomeScreenRenderer settings={s} />;
}

/** Exported so the admin Home designer can render a live preview. */
export function HomeScreenRenderer({ settings: s, previewMode = false }: { settings: AppSettings; previewMode?: boolean }) {
  const cfg = s.homeConfig;
  const groups = cfg.groups.filter((g) => g.enabled);

  const brandFirst = s.appName.slice(0, Math.ceil(s.appName.length / 2));
  const brandRest = s.appName.slice(Math.ceil(s.appName.length / 2));

  return (
    <div className={`w-full bg-muted/40 flex justify-center ${previewMode ? "" : "min-h-screen"}`}>
      <div className={`relative w-full max-w-md bg-background ${previewMode ? "pb-8" : "min-h-screen pb-32"}`}>
        <HomeHeader
          cfg={cfg}
          appLogoUrl={s.appLogoUrl}
          brandFirst={brandFirst}
          brandRest={brandRest}
        />

        {cfg.layout === "interface1" && <Interface1 groups={groups} />}
        {cfg.layout === "interface2" && <Interface2 groups={groups} />}
        {cfg.layout === "interface3" && <Interface3 groups={groups} />}
        {cfg.layout === "interface4" && <Interface4 groups={groups} />}

        {cfg.showPromoChips && cfg.promoChips.length > 0 && (
          <div className="px-5 mt-5 flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {cfg.promoChips.map((t) => (
              <span
                key={t}
                className="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-medium shadow-card"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        {!previewMode && <Link
          to="/scan"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-primary-foreground font-semibold text-base"
          style={{
            background: "linear-gradient(180deg, var(--primary), color-mix(in oklab, var(--primary) 80%, black))",
            boxShadow: "var(--shadow-fab)",
          }}
        >
          <QrCode className="h-5 w-5" />
          Scan QR
        </Link>}
      </div>
    </div>
  );
}

function HomeHeader({
  cfg,
  appLogoUrl,
  brandFirst,
  brandRest,
}: {
  cfg: HomeConfig;
  appLogoUrl: string;
  brandFirst: string;
  brandRest: string;
}) {
  return (
    <header className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 pt-5 pb-4">
      <Link to="/" aria-label="Profile" className="relative z-10 flex min-w-0 items-center gap-2.5">
        <span className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-primary to-bank ring-2 ring-background shadow-card grid place-items-center text-primary-foreground font-semibold">
          R
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block text-[10px] text-muted-foreground">{cfg.greeting}</span>
          <span className="block text-sm font-semibold truncate">{cfg.userName}</span>
        </span>
      </Link>
      <h1 className="justify-self-center shrink-0 font-display text-[15px] font-extrabold tracking-tight flex items-center gap-1.5">
        {appLogoUrl && <img src={appLogoUrl} alt="" className="h-5 w-5 rounded object-contain" />}
        <span>
          <span className="text-primary">{brandFirst}</span>
          <span className="text-bank">{brandRest}</span>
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
                        "linear-gradient(135deg, var(--primary), color-mix(in oklab, var(--primary) 60%, black))",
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

/* ── shared tiles ───────────────────────────────────────────────────── */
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
