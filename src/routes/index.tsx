import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Search,
  Bell,
  QrCode,
  UserPlus,
  Landmark,
  Wallet,
  Smartphone,
  CreditCard,
  Lightbulb,
  Calendar,
  Plane,
  Train,
  Bus,
  Hotel,
} from "lucide-react";
import { useAppSettings } from "@/lib/app-settings";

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
  const home = s.home;
  const brandFirst = s.appName.slice(0, Math.ceil(s.appName.length / 2));
  const brandRest = s.appName.slice(Math.ceil(s.appName.length / 2));
  return (
    <div className="min-h-screen w-full bg-muted/40 flex justify-center">
      <div className="relative w-full max-w-md min-h-screen bg-background pb-32">
        {/* Header: profile + welcome on left, FreedomPay logo centered, icons on right */}
        <header className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-4 pt-5 pb-4">
          <Link
            to="/"
            aria-label="Profile"
            className="relative z-10 flex min-w-0 items-center gap-2.5"
          >
            <span className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-primary to-bank ring-2 ring-background shadow-card grid place-items-center text-primary-foreground font-semibold">
              R
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[10px] text-muted-foreground">Welcome back</span>
              <span className="block text-sm font-semibold truncate">Rahul</span>
            </span>
          </Link>
          <h1 className="justify-self-center shrink-0 font-display text-[15px] font-extrabold tracking-tight flex items-center gap-1.5">
            {s.appLogoUrl && (
              <img src={s.appLogoUrl} alt="" className="h-5 w-5 rounded object-contain" />
            )}
            <span>
              <span className="text-primary">{brandFirst}</span>
              <span className="text-bank">{brandRest}</span>
            </span>
          </h1>
          <div className="relative z-10 flex items-center justify-end gap-0.5">
            {home.showSearch && (
              <button aria-label="Search" className="h-10 w-10 grid place-items-center rounded-full hover:bg-muted">
                <Search className="h-5 w-5" />
              </button>
            )}
            <button aria-label="Notifications" className="h-10 w-10 grid place-items-center rounded-full hover:bg-muted">
              <Bell className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* UPI Money Transfer */}
        {home.showQuickActions && (
          <section className="px-5">
            <h2 className="text-[22px] font-bold tracking-tight mb-4">UPI Money Transfer</h2>
            <div className="grid grid-cols-4 gap-3">
              <ActionTile to="/scan" label="Scan any QR" icon={<QrCode className="h-6 w-6" />} />
              <ActionTile to="/pay-anyone" label="Pay Anyone" icon={<UserPlus className="h-6 w-6" />} />
              <ActionTile to="/to-bank" label="To Bank & Self A/c" icon={<Landmark className="h-6 w-6" />} />
              <ActionTile to="/manage-accounts" label="Manage Accounts" icon={<Wallet className="h-6 w-6" />} />
            </div>
            {home.showBalance && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                <ActionTile to="/balance" label="Balance & History" icon={<Wallet className="h-6 w-6" />} />
              </div>
            )}
          </section>
        )}

        {/* Recharge & Bills */}
        {home.showRechargeBills && (
          <SectionCard title="Recharge & Bills" actionLabel="View More" actionTo="/recharge">
            <div className="grid grid-cols-4 gap-3">
              <FlatTile to="/recharge" label="Mobile Recharge" icon={<Smartphone className="h-6 w-6 text-bank" />} />
              <FlatTile to="/recharge" label="Credit Card Bill" icon={<CreditCard className="h-6 w-6 text-bank" />} />
              <FlatTile to="/recharge" label="Electricity Bill" icon={<Lightbulb className="h-6 w-6 text-bank" />} />
              <FlatTile to="/recharge" label="Loan EMI Payment" icon={<Calendar className="h-6 w-6 text-bank" />} />
            </div>
            <div className="mt-4 mx-auto h-1 w-10 rounded-full bg-muted" />
          </SectionCard>
        )}

        {/* Travel & Tickets */}
        {home.showTravel && (
          <SectionCard title="Travel & Tickets">
            <div className="grid grid-cols-4 gap-3">
              <FlatTile to="/travel" label="Flight" icon={<Plane className="h-6 w-6 text-bank" />} />
              <FlatTile to="/travel" label="Train" icon={<Train className="h-6 w-6 text-bank" />} />
              <FlatTile to="/travel" label="Bus" icon={<Bus className="h-6 w-6 text-bank" />} />
              <FlatTile to="/travel" label="Hotels" icon={<Hotel className="h-6 w-6 text-bank" />} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link
                to="/travel"
                className="rounded-2xl border border-border bg-background px-3 py-3 text-sm font-medium flex items-center gap-2"
              >
                <span className="h-2 w-2 rounded-full bg-bank" /> Mumbai Metro
              </Link>
              <Link
                to="/travel"
                className="rounded-2xl border border-border bg-background px-3 py-3 text-sm font-medium flex items-center gap-2"
              >
                <Plane className="h-4 w-4 text-bank" /> Travel Pass @ ₹1099
              </Link>
            </div>
          </SectionCard>
        )}

        {/* Quick chips */}
        {home.showPromo && (
          <div className="px-5 mt-5 flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {["Pocket Money", "Cashback & Offers", "UPI Lite", "Rewards"].map((t) => (
              <span
                key={t}
                className="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm font-medium shadow-card"
              >
                {t}
              </span>
            ))}
          </div>
        )}

        {/* Floating Scan QR */}
        <Link
          to="/scan"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-2.5 rounded-full px-7 py-3.5 text-primary-foreground font-semibold text-base"
          style={{
            background: "linear-gradient(180deg, var(--primary), color-mix(in oklab, var(--primary) 80%, black))",
            boxShadow: "var(--shadow-fab)",
          }}
        >
          <QrCode className="h-5 w-5" />
          Scan QR
        </Link>

      </div>
    </div>
  );
}

function ActionTile({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-2 group">
      <span className="h-14 w-14 rounded-full bg-bank text-bank-foreground grid place-items-center shadow-card group-active:scale-95 transition-transform">
        {icon}
      </span>
      <span className="text-[12px] leading-tight text-center font-medium text-foreground/80 max-w-[72px]">
        {label}
      </span>
    </Link>
  );
}

function FlatTile({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  return (
    <Link to={to} className="flex flex-col items-center gap-2 group">
      <span className="h-12 w-12 grid place-items-center">{icon}</span>
      <span className="text-[12px] leading-tight text-center text-foreground/80 max-w-[80px]">{label}</span>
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
