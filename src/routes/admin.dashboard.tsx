import { createFileRoute, Link } from "@tanstack/react-router";
import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Landmark,
  Wallet,
  Users,
  Receipt,
  Hash,
  Palette,
  Coins,
  FileText,
  Loader2,
  ShieldCheck,
  Pencil,
  LayoutTemplate,
  Home,
  ListOrdered,
  Ruler,
  ReceiptText,
  CalendarClock,
  Smartphone,
  Video,
  LogOut,
} from "lucide-react";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { adminCheck } from "@/lib/admin-auth.functions";
import { adminLogin, adminLogout } from "@/lib/admin-auth.functions";
import { BankManager } from "@/components/admin/BankManager";
import { AccountManager } from "@/components/admin/AccountManager";
import { BeneficiaryManager } from "@/components/admin/BeneficiaryManager";
import { TransactionManager } from "@/components/admin/TransactionManager";
import { TransactionEditor } from "@/components/admin/TransactionEditor";
import { UtrGenerator } from "@/components/admin/UtrGenerator";
import { AppearanceManager } from "@/components/admin/AppearanceManager";
import { BalanceManager } from "@/components/admin/BalanceManager";
import { ReceiptSettings } from "@/components/admin/ReceiptSettings";
import { TrxnIntDesigner } from "@/components/admin/TrxnIntDesigner";
import { BnhDesigner } from "@/components/admin/BnhDesigner";
import { ReceiptDesigner } from "@/components/admin/ReceiptDesigner";
import { HomeDesigner } from "@/components/admin/HomeDesigner";
import { SizeLayoutManager } from "@/components/admin/SizeLayoutManager";
import { ScheduledTransactions } from "@/components/admin/ScheduledTransactions";
import { PhonePeDesigner } from "@/components/admin/PhonePeDesigner";
import { PhonePeHomeIconManager } from "@/components/admin/PhonePeHomeIconManager";
import { BrandingManager } from "@/components/admin/BrandingManager";
import { PaytmDesigner } from "@/components/admin/PaytmDesigner";
import { VideoHeaderManager } from "@/components/admin/VideoHeaderManager";

export const Route = createFileRoute("/admin/dashboard")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — Settings" },
      { name: "description", content: "Manage application settings, banks, accounts and transactions." },
      { property: "og:title", content: "Admin Dashboard — Settings" },
      { property: "og:description", content: "Manage application settings, banks, accounts and transactions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Admin Dashboard — Settings" },
      { name: "twitter:description", content: "Manage application settings, banks, accounts and transactions." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminDashboardRoute,
  errorComponent: AdminRouteError,
});

const SECTIONS = [
  { id: "phone-pe-icons", label: "ICON WORLD – PHONE PE", icon: Smartphone, Comp: PhonePeHomeIconManager },
  { id: "appearance", label: "Appearance & Night Mode", icon: Palette, Comp: AppearanceManager },
  { id: "video-header", label: "Video Header", icon: Video, Comp: VideoHeaderManager },
  { id: "phone-pe", label: "PHONE PE", icon: Smartphone, Comp: PhonePeDesigner },
  { id: "paytm", label: "PAYTM", icon: Smartphone, Comp: PaytmDesigner },
  { id: "size-layout", label: "Size & Layout", icon: Ruler, Comp: SizeLayoutManager },
  { id: "home-int", label: "HOME", icon: Home, Comp: HomeDesigner },
  { id: "branding", label: "NAME & BRANDING", Comp: BrandingManager },
  { id: "bh-int", label: "B&H", icon: ListOrdered, Comp: BnhDesigner },
  { id: "receipt-int", label: "RECEIPT", icon: ReceiptText, Comp: ReceiptDesigner },
  { id: "trxn-int", label: "TRXN INT", icon: LayoutTemplate, Comp: TrxnIntDesigner },
  { id: "banks", label: "Bank Database", icon: Landmark, Comp: BankManager },
  { id: "accounts", label: "Accounts", icon: Wallet, Comp: AccountManager },
  { id: "beneficiaries", label: "Beneficiaries", icon: Users, Comp: BeneficiaryManager },
  { id: "transactions", label: "Transactions", icon: Receipt, Comp: TransactionManager },
  { id: "txn-editor", label: "Transaction Editor", icon: Pencil, Comp: TransactionEditor },
  { id: "scheduled-txns", label: "Scheduled Transactions", icon: CalendarClock, Comp: ScheduledTransactions },
  { id: "utr", label: "UTR Generator", icon: Hash, Comp: UtrGenerator },
  { id: "balance", label: "Balance", icon: Coins, Comp: BalanceManager },
  { id: "receipt", label: "Receipt Text", icon: FileText, Comp: ReceiptSettings },
] as const;


function AdminDashboardRoute() {
  return (
    <AdminErrorBoundary>
      <AdminDashboard />
    </AdminErrorBoundary>
  );
}

class AdminErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Admin panel failed to render", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <AdminMessage
          title="The Admin Dashboard couldn’t load"
          message="A dashboard section stopped unexpectedly. You can retry or return to Pay Anyone."
          onRetry={() => this.setState({ hasError: false })}
        />
      );
    }
    return this.props.children;
  }
}

function AdminRouteError({ reset }: ErrorComponentProps) {
  return (
    <AdminMessage
      title="The Admin Dashboard couldn’t load"
      message="Something interrupted the dashboard. Please retry or return to Pay Anyone."
      onRetry={reset}
    />
  );
}

function AdminMessage({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-muted/40 px-4 py-10">
      <section className="w-full max-w-md text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-destructive" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-semibold text-foreground">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{message}</p>
        <div className="mt-5 flex justify-center gap-3">
          <Button onClick={onRetry}>Try again</Button>
          <Button asChild variant="outline">
            <Link to="/pay-anyone">Pay Anyone</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}

function AdminDashboard() {
  const check = useServerFn(adminCheck);
  const login = useServerFn(adminLogin);
  const logout = useServerFn(adminLogout);
  const [access, setAccess] = useState<"checking" | "password" | "allowed" | "denied" | "error">("checking");
  const [retryKey, setRetryKey] = useState(0);
  const [active, setActive] = useState<(typeof SECTIONS)[number]["id"]>("phone-pe-icons");

  useEffect(() => {
    let mounted = true;
    setAccess("checking");
    void check()
      .then((r) => {
        if (mounted) setAccess(r.admin ? "allowed" : r.role ? "password" : "denied");
      })
      .catch((error: unknown) => {
        console.error("Could not verify Admin authorization", error);
        if (mounted) setAccess("error");
      });
    return () => {
      mounted = false;
    };
  }, [check, retryKey]);

  if (access === "checking") {
    return (
      <div className="min-h-screen grid place-items-center bg-muted/40">
        <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status" aria-live="polite">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span>Checking administrator access…</span>
        </div>
      </div>
    );
  }

  if (access === "denied") {
    return (
      <AdminMessage
        title="Admin access isn’t available for this account"
        message="The signed-in account does not have the administrator role. No Admin changes were made."
        onRetry={() => setRetryKey((key) => key + 1)}
      />
    );
  }

  if (access === "password") {
    return <AdminPasswordGate onSubmit={async (password) => {
      const result = await login({ data: { password } });
      if (!result.authenticated) return false;
      setRetryKey((key) => key + 1);
      return true;
    }} />;
  }

  if (access === "error") {
    return (
      <AdminMessage
        title="Couldn’t verify administrator access"
        message="The access check did not complete. Check your connection and try again."
        onRetry={() => setRetryKey((key) => key + 1)}
      />
    );
  }

  const activeSection = SECTIONS.find((s) => s.id === active) ?? SECTIONS[0];
  const Active = activeSection.Comp;

  return (
    <div className="app-screen min-h-[100dvh] bg-muted/40" style={{ maxWidth: "100%" }}>
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-9 w-9 rounded-xl bg-primary grid place-items-center text-primary-foreground">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-sm font-bold leading-tight">Admin Panel</h1>
              <p className="text-[11px] text-muted-foreground leading-tight">Live data control</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void logout().then(() => setAccess("password"))}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
            <Link to="/pay-anyone" className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm hover:bg-muted">
              <Home className="h-4 w-4" /> Pay Anyone
            </Link>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 pb-2 no-scrollbar">
          {SECTIONS.map((s) => {
            const Icon = "icon" in s ? s.icon : null;
            const on = s.id === active;
            return (
              <button
                key={s.id}
                onClick={() => setActive(s.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
                  on
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground/70 hover:bg-muted/70"
                }`}
              >
                {Icon && <Icon className="h-4 w-4" />} {s.label}
              </button>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-5">
        <AdminErrorBoundary key={active}>
          <Active />
        </AdminErrorBoundary>
      </main>
    </div>
  );
}

function AdminPasswordGate({ onSubmit }: { onSubmit: (password: string) => Promise<boolean> }) {
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  return <main className="app-screen grid min-h-[100dvh] place-items-center bg-muted/40 px-4 py-10">
    <form className="w-full max-w-sm space-y-4" onSubmit={async (event) => {
      event.preventDefault();
      setSubmitting(true);
      setError("");
      try {
        if (!(await onSubmit(password))) setError("Incorrect Admin password.");
      } catch {
        setError("Could not verify the password. Please try again.");
      } finally {
        setSubmitting(false);
        setPassword("");
      }
    }}>
      <div className="text-center"><ShieldCheck className="mx-auto h-9 w-9 text-primary" /><h1 className="mt-3 text-xl font-bold">Admin password</h1><p className="mt-1 text-sm text-muted-foreground">Enter the password to continue.</p></div>
      <label className="block text-sm font-medium" htmlFor="admin-password">Password</label>
      <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={256} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={submitting || !password}>{submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Continue</Button>
      <Link to="/pay-anyone" className="block text-center text-sm text-muted-foreground hover:text-foreground">Return to Pay Anyone</Link>
    </form>
  </main>;
}
