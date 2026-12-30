import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff, ArrowRight, Wallet } from "lucide-react";
import { useState } from "react";
import { MobileShell, TopBar } from "@/components/upi/MobileShell";
import { PromoBanner } from "@/components/upi/PromoBanner";
import { formatINR, maskAccount, usePrimaryAccount, useTransactions, type MyAccount } from "@/lib/upi-store";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { statusMeta } from "@/lib/screen-config";
import { BnhScreen } from "@/components/upi/BnhScreen";
import { PhonePeBalanceAccountsScreen } from "@/components/upi/PhonePeTransferScreens";
import { PaytmBalanceScreen } from "@/components/upi/PaytmInterface";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "@/lib/active-interface";

export const Route = createFileRoute("/balance")({
  validateSearch: (search: Record<string, unknown>) => search["from"] === "phonepe-wallet" ? { from: "phonepe-wallet" as const } : {},
  head: () => ({
    meta: [
      { title: "Balance & History — FreedomPay" },
      { name: "description", content: "Check your available UPI balance and review recent transactions." },
      { property: "og:title", content: "Balance & History — FreedomPay" },
      { property: "og:description", content: "Check your available UPI balance and review recent transactions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Balance,
});

function Balance() {
  const settings = useAppSettings();
  const { from } = Route.useSearch();
  const primary = usePrimaryAccount();
  const all = useTransactions();
  if (isPaytmGloballyActive(settings)) {
    return <PaytmBalanceScreen settings={settings} />;
  }
  if (isPhonePeGloballyActive(settings)) {
    return <PhonePeBalanceAccountsScreen settings={settings} backFromWallet={from === "phonepe-wallet"} />;
  }
  if (settings.bhInt.enabled) {
    return <BnhScreen settings={settings} account={primary} txns={all} />;
  }
  return <BalanceScreenRenderer settings={settings} account={primary} txns={all} />;
}

/** Exported so the admin Interface Designer can render a live preview. */
export function BalanceScreenRenderer({
  settings,
  account,
  txns,
  previewMode = false,
}: {
  settings: AppSettings;
  account: MyAccount;
  txns: ReturnType<typeof useTransactions>;
  previewMode?: boolean;
}) {
  const [show, setShow] = useState(false);
  const sc = settings.screens;
  const L = sc.labels;
  const tpl = sc.balanceTemplate;
  const on = (id: string) => sc.balanceSections.find((s) => s.id === id)?.enabled ?? true;

  const cardStyle: React.CSSProperties =
    sc.colors.balanceFrom || sc.colors.balanceTo
      ? {
          backgroundImage: `linear-gradient(135deg, ${sc.colors.balanceFrom || "var(--bank)"}, ${sc.colors.balanceTo || "var(--primary)"})`,
          color: sc.colors.balanceText || undefined,
        }
      : {};

  const balanceCard = (
    <div
      className={
        tpl === "b2"
          ? "rounded-2xl bg-muted/60 p-5"
          : tpl === "b3"
            ? "rounded-2xl border border-border bg-card p-5"
            : tpl === "b4"
              ? "rounded-3xl bg-foreground/90 p-5 text-background backdrop-blur"
              : tpl === "b5"
                ? "rounded-3xl border border-border bg-card p-5"
                : "rounded-3xl bg-gradient-to-br from-bank to-primary p-5 text-primary-foreground shadow-card"
      }
      style={tpl === "b1" ? cardStyle : undefined}
    >
      <div className={`text-xs ${tpl === "b1" || tpl === "b4" ? "opacity-80" : "text-muted-foreground"}`}>
        {L.balanceCardLabel}
      </div>
      <div className="mt-2 flex items-center gap-3">
        <div className={tpl === "b4" ? "text-4xl font-bold" : "text-3xl font-bold"}>
          {show ? formatINR(account.balance) : "₹ ••••••"}
        </div>
        <button onClick={() => setShow((s) => !s)} className="opacity-80" aria-label="Toggle balance visibility">
          {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      <div className={`mt-4 text-sm ${tpl === "b1" || tpl === "b4" ? "opacity-90" : "text-muted-foreground"}`}>
        {account.bankName === "Federal Bank" ? "" : account.bankName} • {maskAccount(account.accountNumber)}
      </div>
      {tpl === "b5" && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {[L.manageAccounts, "Statement", "Limits"].map((t) => (
            <span key={t} className="rounded-xl bg-muted px-2 py-2 text-center text-[11px] font-medium">
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  );

  const manageLink = (
    <Link
      to="/manage-accounts"
      className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 active:scale-[0.99]"
      disabled={previewMode}
    >
      <Wallet className="h-5 w-5 text-bank" />
      <span className="flex-1 text-sm font-semibold">{L.manageAccounts}</span>
      <ArrowRight className="h-4 w-4 text-muted-foreground" />
    </Link>
  );

  const recent = (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{L.recentTitle}</h3>
      </div>
      {txns.length === 0 ? (
        <div className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No transactions yet.
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {txns.map((t) => {
            const dt = new Date(t.createdAt);
            const date = `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}/${dt.getFullYear()}`;
            const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
            const meta = statusMeta(t.status);
            return (
              <li key={t.id}>
                <Link to="/history/$txnId" params={{ txnId: t.id }} className="flex items-center gap-3 px-4 py-3 active:bg-muted/40">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-success/15 font-semibold text-success">
                    {t.beneficiaryName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="truncate text-sm font-medium leading-tight">{t.beneficiaryName}</div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground">{date} · {time}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-sm font-semibold tabular-nums">
                      {t.type === "sent" ? "-" : "+"}{formatINR(t.amount)}
                    </div>
                    <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.tone}`}>
                      {meta.label}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  const banner = settings.banner.showOnBalance ? <PromoBanner config={settings.banner} /> : null;

  const blocks: Record<string, React.ReactNode> = {
    balanceCard,
    manage: manageLink,
    recent,
    banner,
  };

  const body = (
    <div className="space-y-4 px-5 pb-10">
      <p className="rounded-xl border border-dashed border-border px-3 py-2 text-center text-[10px] font-bold text-muted-foreground">
        DEMO BALANCE AND TEST TRANSACTIONS · NOT BANK CONFIRMED
      </p>
      {sc.balanceSections.map((s) =>
        on(s.id) && blocks[s.id] ? <div key={s.id}>{blocks[s.id]}</div> : null,
      )}
    </div>
  );

  if (previewMode) {
    return (
      <div className="bg-background">
        <div className="px-5 pb-3 pt-4 text-lg font-bold">{L.balanceTitle}</div>
        {body}
      </div>
    );
  }

  return (
    <MobileShell>
      <TopBar title={L.balanceTitle} />
      {body}
    </MobileShell>
  );
}
