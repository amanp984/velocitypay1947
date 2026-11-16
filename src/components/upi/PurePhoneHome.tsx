import type { CSSProperties } from "react";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  ChevronRight,
  CircleDollarSign,
  Coins,
  CreditCard,
  Eye,
  House,
  Landmark,
  Lightbulb,
  ReceiptText,
  Smartphone,
  Wallet,
} from "lucide-react";
import { PurePhoneBottomNav } from "@/components/upi/PurePhoneBottomNav";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { FONTS, type AppSettings } from "@/lib/app-settings";
import { iconFor } from "@/lib/home-config";

const TRANSFER_ACTIONS = [
  { label: "To Mobile Number", to: "/pay-anyone" as const, icon: Smartphone },
  { label: "To Bank & Self Account", to: "/to-bank" as const, icon: Landmark },
  { label: "Wallet", to: "/manage-accounts" as const, icon: Wallet },
  { label: "Check Balance", to: "/balance" as const, icon: Eye },
];

const BILL_ACTIONS = [
  { label: "Mobile Recharge", to: "/recharge" as const, icon: Smartphone },
  { label: "Electricity Bill", to: "/recharge" as const, icon: Lightbulb },
  { label: "Rent Payment", to: "/recharge" as const, icon: House },
  { label: "Loan Repayment", to: "/recharge" as const, icon: ReceiptText },
];

const LOAN_ACTIONS = [
  { label: "Personal Loan", to: "/explore" as const, icon: CircleDollarSign },
  { label: "Mutual Funds", to: "/explore" as const, icon: Coins },
  { label: "Gold Loan", to: "/explore" as const, icon: Coins },
  { label: "Credit Score", to: "/explore" as const, icon: CreditCard },
];

export function PurePhoneHome({ settings, previewMode = false }: { settings: AppSettings; previewMode?: boolean }) {
  const cfg = settings.purePhoneStyleConfig;
  const appName = cfg.appName || settings.appName;
  const appLogoUrl = cfg.appLogoUrl || settings.appLogoUrl;
  const style = {
    "--primary": cfg.accentColor,
    "--ring": cfg.accentColor,
    "--bank": cfg.accentColor,
    "--background": cfg.backgroundColor,
    "--card": cfg.backgroundColor,
    "--radius-card": cfg.cardRadius,
    "--radius-button": cfg.buttonRadius,
    "--phone-section-gap": cfg.density === "compact" ? "0.85rem" : cfg.density === "comfortable" ? "1.75rem" : "1.25rem",
    "--phone-section-pad": cfg.density === "compact" ? "0.75rem" : cfg.density === "comfortable" ? "1.5rem" : "1.25rem",
    "--phone-item-gap": cfg.density === "compact" ? "0.5rem" : cfg.density === "comfortable" ? "1rem" : "0.75rem",
    backgroundColor: cfg.backgroundColor,
    fontFamily: FONTS[cfg.fontKey]?.family ?? FONTS.system.family,
  } as CSSProperties;
  const otherGroups = settings.homeConfig.groups.filter(
    (group) => group.enabled && group.id !== "transfer" && group.id !== "bills",
  );

  return (
    <div className="min-h-screen w-full bg-muted/40 text-foreground">
      <main className="app-screen pure-phone-page mx-auto min-h-screen w-full max-w-md pb-8" style={style}>
        <header className="flex items-center justify-between gap-3 px-5 pb-4 pt-5">
          <div className="flex min-w-0 items-center gap-3">
            {appLogoUrl ? (
              <img src={appLogoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {(settings.shortName || appName).slice(0, 2)}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-lg font-bold">{settings.homeConfig.greeting || "Welcome"}</p>
              <p className="truncate text-sm text-muted-foreground">{settings.homeConfig.userName || appName}</p>
            </div>
          </div>
          <Link to="/alerts" aria-label="Alerts" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
            <Bell className="h-5 w-5" />
          </Link>
        </header>

        {cfg.promoBanners && settings.bannerVisible && settings.banner.enabled && (
          <div className="px-0">
            <PromoBanner config={settings.banner} />
          </div>
        )}

        <div className="mx-5 mt-3 flex items-center justify-between gap-3 rounded-md bg-muted px-3 py-2">
          <span className="min-w-0 truncate text-xs font-semibold">{appName}</span>
          <span className="shrink-0 rounded-full bg-background px-2 py-1 text-[9px] font-bold text-muted-foreground">SIMULATED DEMO</span>
        </div>

        {settings.home.showQuickActions && (
          <PhoneSection title="Money Transfers" actionLabel="Refer & earn" actionTo="/explore">
            <div className="grid grid-cols-4 gap-2">
              {TRANSFER_ACTIONS.map(({ label, to, icon: Icon }) => (
                <Link key={label} to={to} className="pure-phone-transition flex min-w-0 flex-col items-center gap-2 rounded-md px-1 py-2 text-center hover:bg-muted">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-medium leading-tight">{label}</span>
                </Link>
              ))}
            </div>
          </PhoneSection>
        )}

        {cfg.promoBanners && settings.homeConfig.showPromoChips && settings.homeConfig.promoChips.length > 0 && (
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto border-y border-border bg-muted/40 px-5 py-3">
            {settings.homeConfig.promoChips.map((offer) => (
              <Link key={offer} to="/explore" className="pure-phone-transition flex min-w-48 shrink-0 items-center gap-2 rounded-md border border-border bg-background px-3 py-2.5 text-xs font-medium">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Coins className="h-4 w-4" /></span>
                <span className="line-clamp-2">{offer}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}

        {settings.home.showRechargeBills && (
          <PhoneSection title="Recharge & Bills" actionLabel="More" actionTo="/recharge">
            <div className="grid grid-cols-4 gap-2">
              {BILL_ACTIONS.map(({ label, to, icon: Icon }) => (
                <Link key={label} to={to} className="pure-phone-transition flex min-w-0 flex-col items-center gap-2 text-center">
                  <span className="grid h-12 w-full place-items-center rounded-md border border-border bg-muted/50 text-primary"><Icon className="h-6 w-6" /></span>
                  <span className="text-[11px] font-medium leading-tight">{label}</span>
                </Link>
              ))}
            </div>
            <Link to="/recharge" className="mt-4 flex items-center justify-between gap-3 rounded-md border border-border bg-muted/50 px-3 py-3 text-sm font-medium">
              <span className="flex min-w-0 items-center gap-2"><CreditCard className="h-5 w-5 shrink-0 text-primary" /><span className="truncate">Explore bill payments</span></span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          </PhoneSection>
        )}

        <PhoneSection title="Loans" actionLabel="Explore" actionTo="/explore">
          <div className="grid grid-cols-4 gap-2">
            {LOAN_ACTIONS.map(({ label, to, icon: Icon }) => (
              <Link key={label} to={to} className="pure-phone-transition flex min-w-0 flex-col items-center gap-2 text-center">
                <span className="grid h-12 w-full place-items-center rounded-md border border-border bg-muted/50 text-primary"><Icon className="h-6 w-6" /></span>
                <span className="text-[11px] font-medium leading-tight">{label}</span>
              </Link>
            ))}
          </div>
          <Link to="/explore" className="mt-4 flex items-center justify-between gap-3 rounded-md border border-border bg-muted/50 px-3 py-3 text-sm font-medium">
            <span>Browse demo financial tools</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </Link>
        </PhoneSection>

        <PhoneSection title="Gold, Silver & Platinum" actionLabel="Explore" actionTo="/explore">
          <div className="grid grid-cols-3 gap-2">
            {["Gold", "Silver", "Platinum"].map((metal) => (
              <Link key={metal} to="/explore" className="pure-phone-transition flex min-h-20 flex-col items-center justify-center gap-2 rounded-md border border-border bg-card px-2 py-3 text-center">
                <Coins className="h-6 w-6 text-primary" /><span className="text-xs font-semibold">{metal}</span>
              </Link>
            ))}
          </div>
        </PhoneSection>

        {otherGroups.map((group) => {
          const items = group.items.filter((item) => item.enabled);
          if (!items.length) return null;
          return (
            <PhoneSection key={group.id} title={group.label} actionLabel={group.actionLabel} actionTo={group.actionTo}>
              <div className="divide-y divide-border rounded-md border border-border bg-card px-3">
                {items.map((item) => {
                  const Icon = iconFor(item.icon);
                  return (
                    <Link key={item.id} to={item.to} className="pure-phone-transition flex items-center gap-3 py-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    </Link>
                  );
                })}
              </div>
            </PhoneSection>
          );
        })}

        <p className="px-5 pb-4 pt-6 text-center text-[11px] text-muted-foreground">Demo interface · no actual bank or UPI transfers</p>
        {previewMode && <PurePhoneBottomNav settings={settings} previewMode />}
      </main>
    </div>
  );
}

function PhoneSection({
  title,
  actionLabel,
  actionTo,
  children,
}: {
  title: string;
  actionLabel?: string;
  actionTo?: string;
  children: ReactNode;
}) {
  return (
    <section className="pure-phone-section border-b border-border px-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="min-w-0 text-base font-bold">{title}</h2>
        {actionLabel && actionTo && <Link to={actionTo} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary">{actionLabel}<ChevronRight className="h-3.5 w-3.5" /></Link>}
      </div>
      {children}
    </section>
  );
}