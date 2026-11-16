import type { CSSProperties, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Bell,
  ChevronRight,
  CircleDollarSign,
  Coins,
  CreditCard,
  Eye,
  HelpCircle,
  House,
  Landmark,
  Lightbulb,
  ReceiptText,
  Smartphone,
  Wallet,
} from "lucide-react";
import { PurePhoneBottomNav } from "@/components/upi/PurePhoneBottomNav";
import { FONTS, type AppSettings } from "@/lib/app-settings";
import { iconFor } from "@/lib/home-config";

const TRANSFER_ACTIONS = [
  { label: "To Mobile Number", to: "/pay-anyone" as const, icon: Smartphone },
  { label: "To Bank & Self A/c", to: "/to-bank" as const, icon: Landmark },
  { label: "Wallet", to: "/manage-accounts" as const, icon: Wallet },
  { label: "Check Balance", to: "/balance" as const, icon: Eye },
];

const BILL_ACTIONS = [
  { label: "Mobile Recharge", to: "/recharge" as const, icon: Smartphone },
  { label: "Rent via Credit Card", to: "/recharge" as const, icon: House },
  { label: "Electricity Bill", to: "/recharge" as const, icon: Lightbulb },
  { label: "Loan Repayment", to: "/recharge" as const, icon: ReceiptText },
];

const LOAN_ACTIONS = [
  { label: "Personal Loan", to: "/explore" as const, icon: CircleDollarSign },
  { label: "Mutual Funds Loan", to: "/explore" as const, icon: Coins },
  { label: "Gold Loan", to: "/explore" as const, icon: Coins },
  { label: "Credit Score", to: "/explore" as const, icon: CreditCard },
];

export function PurePhoneHome({ settings, previewMode = false }: { settings: AppSettings; previewMode?: boolean }) {
  const config = settings.purePhoneStyleConfig;
  const appName = config.appName || settings.appName;
  const logo = config.appLogoUrl || settings.appLogoUrl;
  const sectionGap = config.density === "compact" ? "0.75rem" : config.density === "comfortable" ? "1.5rem" : "1.1rem";
  const itemGap = config.density === "compact" ? "0.45rem" : config.density === "comfortable" ? "0.9rem" : "0.65rem";
  const style = {
    "--phone-section-gap": sectionGap,
    "--phone-item-gap": itemGap,
    "--radius-card": config.cardRadius,
    "--radius-button": config.buttonRadius,
    backgroundColor: config.backgroundColor,
    fontFamily: FONTS[config.fontKey]?.family ?? FONTS.system.family,
  } as CSSProperties;

  return (
    <div className="min-h-screen w-full bg-background text-foreground">
      <main className="app-screen pure-phone-page mx-auto min-h-screen w-full max-w-md pb-28" style={style}>
        <section className="pure-phone-hero flex min-h-[19rem] flex-col justify-between bg-primary px-5 pb-6 pt-5 text-primary-foreground">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {logo ? <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-foreground/15"><Coins className="h-5 w-5" aria-hidden="true" /></span>}
              <span className="truncate text-sm font-semibold">{appName}</span>
            </div>
            <Link to="/alerts" aria-label="Help and updates" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-primary-foreground hover:bg-primary-foreground/10"><HelpCircle className="h-5 w-5" /></Link>
          </div>
          <div className="px-2 text-center">
            <p className="text-sm font-medium text-primary-foreground/80">Switch on Auto Top-up on UPI Lite</p>
            <h1 className="mt-1 text-2xl font-bold leading-tight">Never run out of balance</h1>
            <Link to="/balance" className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary-foreground px-4 py-2 text-sm font-semibold text-primary">
              Explore demo balance <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mx-auto flex items-center gap-2 rounded-full border border-primary-foreground/20 bg-primary-foreground/10 px-4 py-2 text-xs font-bold tracking-wide">
            <Wallet className="h-4 w-4" aria-hidden="true" /> UPI LITE · SIMULATED DEMO
          </div>
        </section>

        <PhoneSection title="Money Transfers" actionLabel="Demo offers" actionTo="/explore">
          <div className="grid grid-cols-4 gap-2">
            {TRANSFER_ACTIONS.map(({ label, to, icon: Icon }) => (
              <Link key={label} to={to} className="pure-phone-transition flex min-w-0 flex-col items-center gap-2 rounded-md px-1 py-2 text-center hover:bg-muted">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                <span className="text-[11px] font-medium leading-tight">{label}</span>
              </Link>
            ))}
          </div>
        </PhoneSection>

        {config.promoBanners && settings.homeConfig.showPromoChips && settings.homeConfig.promoChips.length > 0 && (
          <div className="no-scrollbar flex gap-2 overflow-x-auto border-y border-border bg-muted/40 px-5 py-3">
            {settings.homeConfig.promoChips.map((offer) => (
              <Link key={offer} to="/explore" className="pure-phone-transition flex min-w-48 shrink-0 items-center gap-2 rounded-md border border-border bg-card px-3 py-2.5 text-xs font-medium">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Coins className="h-4 w-4" aria-hidden="true" /></span>
                <span className="line-clamp-2">{offer}</span><ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}

        {settings.home.showRechargeBills && (
          <PhoneSection title="Recharge & Bills" actionLabel="More" actionTo="/recharge">
            <div className="grid grid-cols-4 gap-2">
              {BILL_ACTIONS.map(({ label, to, icon: Icon }) => (
                <Link key={label} to={to} className="pure-phone-transition flex min-w-0 flex-col items-center gap-2 text-center">
                  <span className="grid h-12 w-full place-items-center rounded-md border border-border bg-muted/50 text-primary"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                  <span className="text-[11px] font-medium leading-tight">{label}</span>
                </Link>
              ))}
            </div>
            <Link to="/recharge" className="mt-3 flex items-center justify-between gap-3 rounded-md border border-border bg-muted/50 px-3 py-2.5 text-sm font-medium">
              <span className="flex min-w-0 items-center gap-2"><CreditCard className="h-5 w-5 shrink-0 text-primary" /><span className="truncate">Browse demo bill payments</span></span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          </PhoneSection>
        )}

        <PhoneSection title="Loans" actionLabel="More" actionTo="/explore">
          <div className="grid grid-cols-4 gap-2">
            {LOAN_ACTIONS.map(({ label, to, icon: Icon }) => (
              <Link key={label} to={to} className="pure-phone-transition flex min-w-0 flex-col items-center gap-2 text-center">
                <span className="grid h-12 w-full place-items-center rounded-md border border-border bg-muted/50 text-primary"><Icon className="h-6 w-6" aria-hidden="true" /></span>
                <span className="text-[11px] font-medium leading-tight">{label}</span>
              </Link>
            ))}
          </div>
          <Link to="/explore" className="mt-3 flex items-center justify-between gap-3 rounded-md border border-border bg-muted/50 px-3 py-2.5 text-sm font-medium">
            <span className="min-w-0 truncate">Explore simulated financial tools</span><ChevronRight className="h-4 w-4 shrink-0" />
          </Link>
        </PhoneSection>

        <PhoneSection title="Gold, Silver & Platinum" actionLabel="Explore" actionTo="/explore">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {["Gold", "Silver", "Platinum"].map((metal) => (
              <Link key={metal} to="/explore" className="pure-phone-transition flex min-h-20 min-w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-3 text-center">
                <Coins className="h-6 w-6 text-primary" aria-hidden="true" /><span className="text-xs font-semibold">{metal}</span>
              </Link>
            ))}
          </div>
        </PhoneSection>

        {settings.homeConfig.groups.filter((group) => group.enabled && !["transfer", "bills"].includes(group.id)).map((group) => {
          const items = group.items.filter((item) => item.enabled);
          if (!items.length) return null;
          return <PhoneSection key={group.id} title={group.label} actionLabel={group.actionLabel} actionTo={group.actionTo}>
            <div className="divide-y divide-border rounded-md border border-border bg-card px-3">
              {items.map((item) => {
                const Icon = iconFor(item.icon);
                return <Link key={item.id} to={item.to} className="pure-phone-transition flex items-center gap-3 py-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span><ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>;
              })}
            </div>
          </PhoneSection>;
        })}

        <p className="px-5 pb-4 pt-6 text-center text-[11px] text-muted-foreground">Demo interface · no actual bank or UPI transfers</p>
        {previewMode && <PurePhoneBottomNav settings={settings} previewMode />}
      </main>
    </div>
  );
}

function PhoneSection({ title, actionLabel, actionTo, children }: {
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