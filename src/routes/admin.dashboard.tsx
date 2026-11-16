import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Landmark,
  Wallet,
  Users,
  Receipt,
  Hash,
  Palette,
  Coins,
  FileText,
  LogOut,
  Loader2,
  ShieldCheck,
  Pencil,
  LayoutTemplate,
  Home,
  ListOrdered,
  Ruler,
  ReceiptText,
  CalendarClock,
} from "lucide-react";
import { adminCheck, adminLogout } from "@/lib/admin-auth.functions";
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

export const Route = createFileRoute("/admin/dashboard")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — PayFlow" },
      { name: "description", content: "Manage PayFlow demo settings, banks, accounts and transactions." },
      { property: "og:title", content: "Admin Dashboard — PayFlow" },
      { property: "og:description", content: "Manage PayFlow demo settings, banks, accounts and transactions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Admin Dashboard — PayFlow" },
      { name: "twitter:description", content: "Manage PayFlow demo settings, banks, accounts and transactions." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminDashboard,
});

const SECTIONS = [
  { id: "appearance", label: "Appearance & Theme", icon: Palette, Comp: AppearanceManager },
  { id: "size-layout", label: "Size & Layout", icon: Ruler, Comp: SizeLayoutManager },
  { id: "home-int", label: "HOME", icon: Home, Comp: HomeDesigner },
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


function AdminDashboard() {
  const nav = useNavigate();
  const check = useServerFn(adminCheck);
  const logout = useServerFn(adminLogout);
  const [access, setAccess] = useState<"checking" | "allowed" | "denied">("checking");
  const [active, setActive] = useState<(typeof SECTIONS)[number]["id"]>("appearance");

  useEffect(() => {
    let mounted = true;
    check().then((r) => {
      if (mounted) setAccess(r.admin ? "allowed" : "denied");
    }).catch(() => {
      if (mounted) setAccess("denied");
    });
    return () => {
      mounted = false;
    };
  }, [check]);

  const doLogout = async () => {
    await logout();
    nav({ to: "/pay-anyone", replace: true });
  };

  if (access === "checking") {
    return (
      <div className="min-h-screen grid place-items-center bg-muted/40">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (access === "denied") {
    return (
      <div className="min-h-screen grid place-items-center bg-muted/40 px-5">
        <div className="w-full max-w-sm text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-muted-foreground" />
          <h1 className="mt-4 text-xl font-bold">Admin access required</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This dashboard requires an authenticated administrator session.
          </p>
          <Link
            to="/pay-anyone"
            className="mt-5 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Back to Pay Anyone
          </Link>
        </div>
      </div>
    );
  }

  const Active = SECTIONS.find((s) => s.id === active)!.Comp;

  return (
    <div className="min-h-screen bg-muted/40">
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
          <button
            onClick={doLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm hover:bg-muted"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 pb-2 no-scrollbar">
          {SECTIONS.map((s) => {
            const Icon = s.icon;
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
                <Icon className="h-4 w-4" /> {s.label}
              </button>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-5">
        <Active />
      </main>
    </div>
  );
}
