import { useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefCallback } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, Ban, Bell, Building2, CircleAlert, CircleCheck, CircleHelp, CircleX,
  Clock, Clock3, Copy, CreditCard, Download, House, Landmark, LockKeyhole, OctagonX, QrCode,
  ReceiptText, RefreshCw, ScanLine, Search, Send, Share2, ShieldCheck, TriangleAlert,
  UserRound, UserRoundPlus, Wallet,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { buildDraftFrom, setDraft, setPrimaryAccount, useAccounts, formatINR, maskAccount, type MyAccount, type Transaction, useTransactions } from "@/lib/upi-store";
import { maskUpiId, paymentMethodLabel } from "@/lib/upi-recipient";
import { renderReceiptImage, shareReceipt } from "@/lib/receipt-image";
import { getPaytmScreenLayers, isRequiredPaytmDisclosure, type PaytmLayer, type PaytmScreenId } from "@/lib/paytm-config";

const ICONS: Record<string, LucideIcon> = {
  House, Send, QrCode, Clock3, Wallet, UserRound, UserRoundPlus, Search, Bell, Landmark,
  ReceiptText, ArrowRight, ArrowLeft, ScanLine, ShieldCheck, LockKeyhole, CircleCheck,
  CircleX, Clock, CircleAlert, TriangleAlert, Ban, OctagonX, CircleHelp, RefreshCw,
  CreditCard, Building2, Copy, Share2,
};

function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  const Component = ICONS[name] ?? CircleHelp;
  return <Component size={size} className={className} aria-hidden="true" />;
}

export function PaytmBrand({ settings, compact = false }: { settings: AppSettings; compact?: boolean }) {
  const config = settings.paytmConfig;
  const displayName = config.branding.displayName || settings.appName;
  const logo = config.branding.logoUrl || settings.appLogoUrl;
  return <div className="flex min-w-0 items-center gap-2.5">
    {logo ? <img src={logo} alt="" className={`shrink-0 rounded-lg object-contain ${compact ? "h-8 w-8" : "h-10 w-10"}`} /> : <span className={`grid shrink-0 place-items-center rounded-lg border border-current/15 bg-card text-primary ${compact ? "h-8 w-8" : "h-10 w-10"}`}><Icon name="CreditCard" size={compact ? 17 : 20} /></span>}
    <span className="min-w-0">
      <span className={`block truncate font-bold ${compact ? "text-sm" : "text-base"}`}>{displayName}</span>
      {!compact && config.branding.tagline && <span className="block truncate text-[10px] opacity-70">{config.branding.tagline}</span>}
    </span>
  </div>;
}

export function PaytmBottomNav({ settings }: { settings: AppSettings }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const config = settings.paytmConfig;
  return <nav aria-label="PAYTM-inspired navigation" className="paytm-nav fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t px-1 pb-[max(env(safe-area-inset-bottom),0.35rem)] shadow-[0_-4px_18px_rgba(15,35,60,0.08)]" style={{ height: `calc(${config.layout.navHeight}px + env(safe-area-inset-bottom))`, backgroundColor: config.colors.card, borderColor: `${config.colors.text}18` }}>
    {config.navigation.map((item) => {
      const active = pathname === item.to || (item.to !== "/" && pathname.startsWith(item.to));
      const layer = config.screens.navigation.find((entry) => entry.id === `nav.${item.id}`);
      if (layer?.visible === false) return null;
      return <Link key={item.id} to={item.to} aria-current={active ? "page" : undefined} className={`absolute top-0 flex min-w-0 flex-col items-center justify-center gap-1 overflow-hidden px-1 text-[10px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`} style={{ left: `${layer?.x ?? 0}%`, width: `${layer?.width ?? 20}%`, height: "100%", zIndex: layer?.zIndex ?? 1, fontSize: layer ? `${layer.fontSize}px` : undefined, color: active ? config.colors.accent : layer?.color }}>
        <Icon name={layer?.iconName ?? item.iconName} size={layer?.iconSize ?? 19} />
        <span className="max-w-full truncate">{layer?.content ?? item.label}</span>
      </Link>;
    })}
  </nav>;
}

function layerValue(layer: PaytmLayer, settings: AppSettings, balanceValue?: string, txn?: Transaction, customerName = "", accountName = "", accountNumber = "", accountBankName = "") {
  switch (layer.binding) {
    case "appName": return settings.paytmConfig.branding.displayName || settings.appName;
    case "customerName": return customerName || layer.content || "Customer";
    case "customerInitials": return customerName.split(/\s+/).filter(Boolean).map((part) => part[0] ?? "").slice(0, 2).join("").toUpperCase() || "A";
    case "accountName": return accountName || layer.content;
    case "accountNumber": return accountNumber || layer.content;
    case "balance": return balanceValue ?? "Demo balance unavailable";
    case "recipient": {
      const value = txn?.beneficiaryName || layer.content;
      return layer.id.startsWith("details.") ? `Recipient: ${value}` : value;
    }
    case "amount": {
      const value = txn ? formatINR(txn.amount) : layer.content;
      return layer.id.startsWith("details.") ? `Amount: ${value}` : value;
    }
    case "bank": {
      const value = txn?.bankName || accountBankName || layer.content;
      return layer.id.startsWith("details.") ? `Recipient bank: ${value}` : value;
    }
    case "account": {
      const value = txn?.accountNumber ? maskAccount(txn.accountNumber) : txn?.upiId ? maskUpiId(txn.upiId) : layer.content;
      return layer.id.startsWith("details.") ? `Recipient account / UPI: ${value}` : value;
    }
    case "senderBank": {
      const value = txn?.fromBankName || accountBankName || layer.content;
      return layer.id.startsWith("details.") ? `Sender bank: ${value}` : value;
    }
    case "senderAccount": {
      const value = txn?.fromAccountMasked || accountNumber || layer.content;
      return layer.id.startsWith("details.") ? `Sender account: ${value}` : value;
    }
    case "remarks": return txn?.note || "No remark recorded";
    case "reference": {
      const value = txn?.utr || "—";
      return layer.id.startsWith("details.") ? `Reference: ${value}` : value;
    }
    case "transactionId": {
      const value = txn?.txnId || "—";
      return layer.id.startsWith("details.") ? `Transaction ID: ${value}` : value;
    }
    case "dateTime": {
      const value = txn ? new Date(txn.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : layer.content;
      return layer.id.startsWith("details.") ? `Date & time: ${value}` : value;
    }
    case "status": {
      const value = txn ? `${txn.status[0]?.toUpperCase() ?? ""}${txn.status.slice(1)} · test` : layer.content;
      return layer.id.startsWith("details.") ? `Status: ${value}` : value;
    }
    case "paymentMethod": {
      const value = txn ? `${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · test` : layer.content;
      return layer.id.startsWith("details.") ? `Payment method: ${value}` : value;
    }
    default: return layer.content;
  }
}

function layerStyle(layer: PaytmLayer, settings: AppSettings): CSSProperties {
  const layerFont = layer.fontKey === "system" ? "system-ui, sans-serif" : layer.fontKey === "jakarta" ? "'Plus Jakarta Sans', system-ui, sans-serif" : layer.fontKey === "manrope" ? "Manrope, system-ui, sans-serif" : layer.fontKey === "roboto" ? "Roboto, system-ui, sans-serif" : "Inter, system-ui, sans-serif";
  const shadows: Record<PaytmLayer["shadow"], string> = { none: "none", soft: "0 2px 6px rgba(15,35,60,0.12)", medium: "0 5px 14px rgba(15,35,60,0.18)", strong: "0 9px 24px rgba(15,35,60,0.24)" };
  return {
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    width: `${layer.width}%`,
    minHeight: `${Math.max(3, layer.height)}%`,
    zIndex: layer.zIndex,
    color: layer.kind === "button" ? "#ffffff" : layer.color,
    backgroundColor: layer.kind === "card" ? layer.backgroundColor === "transparent" ? settings.paytmConfig.colors.card : layer.backgroundColor : layer.kind === "button" ? settings.paytmConfig.colors.accent : layer.kind === "field" ? settings.paytmConfig.colors.card : layer.backgroundColor,
    borderColor: layer.kind === "field" ? `${settings.paytmConfig.colors.text}24` : layer.borderColor,
    borderWidth: `${layer.borderWidth}px`,
    borderRadius: `${layer.borderRadius}px`,
    boxShadow: shadows[layer.shadow],
    padding: `${layer.padding}px`,
    margin: `${layer.margin}px`,
    fontSize: `${layer.fontSize}px`,
    fontFamily: layerFont,
    fontWeight: layer.fontWeight,
    textAlign: layer.align,
    transform: `rotate(${layer.rotation}deg)`,
    transformOrigin: "center",
    boxSizing: "border-box",
  };
}

export function PaytmPreviewCanvas({
  settings,
  screen,
  previewMode = true,
  balanceValue,
  customerName,
  accountName,
  accountNumber,
  accountBankName,
  transaction,
  selectedId,
  onSelect,
  onPointerDown,
  onResizePointerDown,
  onPointerMove,
  onPointerUp,
  canvasRef,
}: {
  settings: AppSettings;
  screen: PaytmScreenId;
  previewMode?: boolean;
  balanceValue?: string;
  customerName?: string;
  accountName?: string;
  accountNumber?: string;
  accountBankName?: string;
  transaction?: Transaction;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onPointerDown?: (id: string, event: ReactPointerEvent<HTMLDivElement>) => void;
  onResizePointerDown?: (id: string, event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPointerMove?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  canvasRef?: RefCallback<HTMLDivElement>;
}) {
  const config = settings.paytmConfig;
  const layers = getPaytmScreenLayers(config, screen);
  const font = config.typography.fontKey === "system" ? "system-ui, sans-serif" : config.typography.fontKey === "jakarta" ? "'Plus Jakarta Sans', system-ui, sans-serif" : config.typography.fontKey === "manrope" ? "Manrope, system-ui, sans-serif" : config.typography.fontKey === "roboto" ? "Roboto, system-ui, sans-serif" : "Inter, system-ui, sans-serif";
  const rootStyle: CSSProperties = {
    backgroundColor: config.colors.background,
    color: config.colors.text,
    fontFamily: font,
  };
  const previewTxn: Transaction = transaction ?? {
    id: "paytm-preview-only", amount: 845, type: "sent", status: screen === "failed" ? "failed" : screen === "pending" ? "pending" : "success", beneficiaryName: "Preview recipient", accountNumber: "0000123456", bankId: "", bankName: "Preview bank", utr: "TEST-REFERENCE", txnId: "TEST-TRANSACTION", createdAt: 1_798_848_000_000,
  };
  return <div ref={canvasRef} data-testid="paytm-preview-canvas" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} className={`relative mx-auto ${previewMode ? "h-[min(74dvh,740px)] min-h-[500px] max-w-[390px] rounded-[1.7rem] border-4 border-foreground/80 shadow-card" : "h-[min(92dvh,960px)] min-h-[720px] max-w-md"} w-full overflow-hidden`} style={rootStyle}>
    {previewMode && <div className="pointer-events-none absolute inset-x-0 top-0 z-[100] bg-black/75 px-2 py-1 text-center text-[9px] font-bold tracking-wide text-white">ADMIN PREVIEW · TEST DATA ONLY · NOT BANK CONFIRMED</div>}
    {layers.map((layer) => {
      if (!layer.visible) return null;
      const active = selectedId === layer.id;
      const imageUrl = config.branding.logoUrl || settings.appLogoUrl;
      const content = layerValue(layer, settings, balanceValue ?? "₹845.00 · preview", previewTxn, customerName ?? "Preview customer", accountName ?? "Demo bank account", accountNumber ?? "•••• 0000", accountBankName ?? "Demo bank");
      const inner = layer.kind === "image"
        ? imageUrl ? <img src={imageUrl} alt="App logo preview" className="h-full w-full object-contain" /> : <Icon name={layer.iconName} size={layer.iconSize} />
        : layer.kind === "icon" ? <Icon name={layer.iconName} size={layer.iconSize} />
          : <span className="flex min-w-0 items-center justify-center gap-1.5 break-words leading-tight">
            {(layer.kind === "button" || layer.kind === "field") && <Icon name={layer.iconName} size={Math.min(18, layer.iconSize)} />}
            {content}
          </span>;
      const requiredDisclosure = isRequiredPaytmDisclosure(layer.id);
      const className = `absolute flex items-center overflow-hidden border ${layer.kind === "field" ? "border-solid" : "border-transparent"} ${onSelect && !layer.locked && !requiredDisclosure ? "cursor-move touch-none" : ""} ${active ? "outline outline-2 outline-offset-1 outline-primary" : ""}`;
      const style = layerStyle(layer, settings);
      const sharedContent = <>{inner}{active && onResizePointerDown && !layer.locked && !requiredDisclosure && <button type="button" aria-label={`Resize ${layer.label}`} onPointerDown={(event) => { event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); onResizePointerDown(layer.id, event); }} className="absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize rounded-tl-md bg-primary text-primary-foreground"><span className="sr-only">Resize</span></button>}</>;
      if (layer.to && !onSelect && !previewMode) return <Link key={layer.id} to={layer.to} data-testid={`paytm-layer-${layer.id}`} className={className} style={style}>{sharedContent}</Link>;
      return <div
        key={layer.id}
        data-testid={`paytm-layer-${layer.id}`}
        role={onSelect ? "button" : undefined}
        tabIndex={onSelect ? 0 : undefined}
        aria-label={onSelect ? layer.label : undefined}
        aria-pressed={onSelect ? active : undefined}
        onKeyDown={onSelect ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(layer.id); } } : undefined}
        onClick={() => onSelect?.(layer.id)}
        onPointerDown={(event) => { if (onPointerDown) { event.currentTarget.setPointerCapture(event.pointerId); onPointerDown(layer.id, event); } }}
        className={className}
        style={style}
      >{sharedContent}</div>;
    })}
  </div>;
}

export function PaytmHomeScreen({ settings }: { settings: AppSettings }) {
  const accounts = useAccounts();
  const primary = accounts.find((account) => account.isPrimary) ?? accounts[0];
  const balanceValue = primary ? `${formatINR(primary.balance)} · demo` : "No demo balance linked";
  return <main className="paytm-page mx-auto min-h-[calc(100dvh-5rem)] max-w-md overflow-hidden pb-24" style={{ backgroundColor: settings.paytmConfig.colors.background }}>
    <PaytmPreviewCanvas settings={settings} screen="home" previewMode={false} balanceValue={balanceValue} customerName={primary?.holderName ?? "Account holder"} accountName={primary?.bankName ?? "No linked account"} accountNumber={primary ? maskAccount(primary.accountNumber) : "—"} accountBankName={primary?.bankName ?? ""} />
    <Link to="/scan" className="fixed bottom-[calc(76px+env(safe-area-inset-bottom))] left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg"><QrCode className="h-4 w-4" />Scan QR</Link>
    <div className="sr-only" aria-live="polite">Current demo balance: {balanceValue}</div>
  </main>;
}

function PaytmAccountCard({ account, active }: { account: MyAccount; active: boolean }) {
  const bank = useBankRecord(account.bankId);
  const [saving, setSaving] = useState(false);
  const chooseAccount = async () => {
    if (active || saving) return;
    setSaving(true);
    try {
      await setPrimaryAccount(account.id);
      toast.success("Primary account updated");
    } catch {
      toast.error("Could not change the primary account");
    } finally {
      setSaving(false);
    }
  };
  return <li className="min-w-[220px] rounded-2xl border bg-card p-4 shadow-sm" style={{ borderColor: active ? "var(--primary)" : `${account.isPrimary ? "var(--primary)" : "var(--border)"}` }}>
    <div className="flex min-w-0 items-center gap-3"><BankLogo bank={bank} size="md" /><div className="min-w-0"><p className="truncate text-sm font-semibold">{bank?.name ?? account.bankName}</p><p className="text-xs text-muted-foreground">{maskAccount(account.accountNumber)}</p></div></div>
    <p className="mt-3 text-lg font-bold tabular-nums">{formatINR(account.balance)}</p>
    <button type="button" aria-pressed={active} disabled={active || saving} onClick={() => void chooseAccount()} className="mt-3 min-h-10 w-full rounded-xl border px-3 text-xs font-semibold disabled:opacity-70">{active ? "Selected account" : saving ? "Updating…" : "Use this account"}</button>
  </li>;
}

export function PaytmBalanceScreen({ settings }: { settings: AppSettings }) {
  const accounts = useAccounts().filter((account) => account.isActive !== false);
  const transactions = useTransactions();
  const primary = accounts.find((account) => account.isPrimary) ?? accounts[0];
  const [query, setQuery] = useState("");
  const visible = transactions.filter((txn) => `${txn.beneficiaryName} ${txn.bankName} ${txn.txnId} ${txn.utr}`.toLowerCase().includes(query.toLowerCase())).slice(0, 8);
  return <main className="paytm-page mx-auto min-h-screen max-w-md pb-28" style={{ backgroundColor: settings.paytmConfig.colors.background }}>
    <header className="sticky top-0 z-10 border-b px-4 pb-4 pt-3" style={{ backgroundColor: settings.paytmConfig.branding.headerBackground || settings.paytmConfig.colors.card, borderColor: `${settings.paytmConfig.colors.text}15` }}>
      <PaytmBrand settings={settings} compact />
      <div className="mt-4 flex items-center justify-between gap-2"><h1 className="text-xl font-bold">Balance & History</h1><Link to="/statement" className="rounded-full border px-3 py-2 text-xs font-semibold">Statement</Link></div>
    </header>
    <section className="px-4 pt-4">
      <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-bold">Linked accounts</h2><Link to="/manage-accounts" className="text-xs font-semibold text-primary">Manage accounts</Link></div>
      {accounts.length ? <ul className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-2">{accounts.map((account) => <PaytmAccountCard key={account.id} account={account} active={account.id === primary?.id} />)}</ul> : <p className="mt-3 rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">No active linked accounts are available.</p>}
      {primary && <div className="mt-2 rounded-2xl bg-card p-4 shadow-sm"><p className="text-xs text-muted-foreground">Available demo balance · {primary.bankName}</p><p className="mt-1 text-2xl font-bold tabular-nums">{formatINR(primary.balance)}</p><p className="mt-1 text-xs text-muted-foreground">{maskAccount(primary.accountNumber)} · {primary.holderName}</p></div>}
      <div className="mt-4 rounded-2xl border border-dashed bg-card/70 p-4"><h2 className="text-sm font-semibold">Receive money</h2><p className="mt-1 text-xs leading-relaxed text-muted-foreground">Incoming bank transfers are not connected in this test build. This screen only shows saved demo account records.</p></div>
    </section>
    <section className="mt-5 px-4">
      <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-bold">Payment history</h2><Link to="/history" className="text-xs font-semibold text-primary">View all</Link></div>
      <label className="mt-3 flex items-center gap-2 rounded-xl border bg-card px-3"><Search className="h-4 w-4 text-muted-foreground" /><input aria-label="Search balance history" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions" className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-hidden" /></label>
      {visible.length ? <ul className="mt-3 overflow-hidden rounded-2xl border bg-card">{visible.map((txn) => <TransactionRow key={txn.id} txn={txn} settings={settings} />)}</ul> : <p className="mt-3 rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">{query ? "No saved transactions match this search." : "No saved transactions yet."}</p>}
    </section>
  </main>;
}

const HISTORY_FILTERS = ["Sent", "Received", "Success", "Pending", "Processing", "Failed", "Incomplete"] as const;

function TransactionRow({ txn, settings }: { txn: Transaction; settings: AppSettings }) {
  const bank = useBankRecord(txn.bankId);
  const statusText = txn.status === "success" ? "Successful · test" : `${txn.status[0]?.toUpperCase() ?? ""}${txn.status.slice(1)} · test`;
  return <li>
    <Link to="/history/$txnId" params={{ txnId: txn.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-4" style={{ borderColor: `${settings.paytmConfig.colors.text}15` }}>
      <span className="flex min-w-0 items-center gap-3">
        {bank ? <BankLogo bank={bank} size="md" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Icon name={txn.type === "received" ? "ArrowLeft" : "Send"} /></span>}
        <span className="min-w-0"><span className="block truncate text-sm font-semibold">{txn.beneficiaryName}</span><span className="mt-1 block truncate text-[11px] text-muted-foreground">{new Date(txn.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span><span className="mt-1 block truncate text-[10px] text-muted-foreground">{statusText}</span></span>
      </span>
      <span className="text-right"><span className="block whitespace-nowrap text-sm font-bold tabular-nums">{txn.type === "received" ? "+" : "−"}{formatINR(txn.amount)}</span><span className="mt-1 block max-w-28 truncate text-[10px] text-muted-foreground">{txn.bankName || (txn.upiId ? maskUpiId(txn.upiId) : "Demo transfer")}</span></span>
    </Link>
  </li>;
}

export function PaytmHistoryScreen({ settings, transactions }: { settings: AppSettings; transactions?: Transaction[] }) {
  const storedTransactions = useTransactions();
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<(typeof HISTORY_FILTERS)[number] | null>(null);
  const txns = transactions ?? storedTransactions;
  const filtered = txns.filter((txn) => {
    const text = `${txn.beneficiaryName} ${txn.bankName} ${txn.txnId} ${txn.utr} ${txn.upiId ?? ""} ${txn.accountNumber ?? ""}`.toLowerCase();
    const matchesText = text.includes(query.toLowerCase());
    const matchesFilter = !activeFilter
      || (activeFilter === "Sent" && txn.type === "sent")
      || (activeFilter === "Received" && txn.type === "received")
      || (activeFilter !== "Sent" && activeFilter !== "Received" && txn.status === activeFilter.toLowerCase());
    return matchesText && matchesFilter;
  });
  const downloadStatement = () => {
    const header = ["Date", "Name", "Description", "Type", "Status", "Amount", "Transaction ID", "Reference"];
    const rows = filtered.map((txn) => [new Date(txn.createdAt).toISOString(), txn.beneficiaryName, txn.upiId ? maskUpiId(txn.upiId) : txn.accountNumber ? maskAccount(txn.accountNumber) : txn.bankName, txn.type, txn.status, txn.amount.toFixed(2), txn.txnId, txn.utr]);
    const csv = [header, ...rows].map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "payflow-demo-transactions.csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <main className="paytm-page mx-auto min-h-screen max-w-md pb-28" style={{ backgroundColor: settings.paytmConfig.colors.background }}>
    <header className="sticky top-0 z-10 border-b px-4 pb-4 pt-3" style={{ backgroundColor: settings.paytmConfig.branding.headerBackground || settings.paytmConfig.colors.card, borderColor: `${settings.paytmConfig.colors.text}15` }}>
      <PaytmBrand settings={settings} compact />
      <div className="mt-4 flex items-center justify-between gap-3"><h1 className="text-xl font-bold">Transaction history</h1><div className="flex shrink-0 items-center gap-2"><Link to="/statement" className="text-xs font-semibold text-primary">Date filters</Link><Button type="button" size="sm" variant="outline" onClick={downloadStatement}><Download className="h-4 w-4" />CSV</Button></div></div>
      <label className="mt-3 flex items-center gap-2 rounded-xl border bg-background px-3" style={{ borderColor: `${settings.paytmConfig.colors.text}22` }}><Search className="h-4 w-4 text-muted-foreground" /><input aria-label="Search transactions" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions" className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-hidden" /></label>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">{HISTORY_FILTERS.map((filter) => <Button key={filter} type="button" size="sm" variant={activeFilter === filter ? "default" : "outline"} aria-pressed={activeFilter === filter} onClick={() => setActiveFilter(activeFilter === filter ? null : filter)} className="shrink-0">{filter}</Button>)}</div>
    </header>
    <p className="border-b px-4 py-2 text-center text-[10px] font-bold tracking-wide text-muted-foreground">SIMULATED TRANSACTIONS · NOT BANK CONFIRMED</p>
    {filtered.length ? <ul>{filtered.map((txn) => <TransactionRow key={txn.id} txn={txn} settings={settings} />)}</ul> : <p className="px-5 py-16 text-center text-sm text-muted-foreground">{query ? "No transactions match your search." : "No saved test transactions yet."}</p>}
  </main>;
}

export function PaytmTransactionScreen({ settings, txn, receipt = false, extraSlot, mode = "details" }: { settings: AppSettings; txn: Transaction; receipt?: boolean; extraSlot?: ReactNode; mode?: "details" | "result" }) {
  const navigate = useNavigate();
  const [sharing, setSharing] = useState(false);
  const [view, setView] = useState<"details" | "result" | "receipt">(receipt ? "receipt" : mode);
  const [returnView, setReturnView] = useState<"details" | "result">(mode);
  const [moreOpen, setMoreOpen] = useState(false);
  const senderBank = useBankRecord(txn.fromBankId);
  const failed = txn.status === "failed" || txn.status === "incomplete";
  const pending = txn.status === "pending" || txn.status === "processing";
  const preset = settings.paytmConfig.failurePresets[settings.paytmConfig.activeFailurePreset];
  const senderBankName = txn.fromBankName || senderBank?.name || "Not in saved record";
  const senderAccount = txn.fromAccountMasked || "Not in saved record";
  const screen: PaytmScreenId = view === "receipt" ? "receipt" : view === "result" ? failed ? "failed" : pending ? "pending" : "success" : "details";
  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`);
    }
  };
  const share = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      await shareReceipt(txn, { demo: true });
    } catch {
      toast.error("Could not share the test receipt.");
    } finally {
      setSharing(false);
    }
  };
  const download = async () => {
    try {
      const blob = await renderReceiptImage(txn);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `test-receipt-${txn.txnId || txn.id}.png`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Test receipt downloaded");
    } catch {
      toast.error("Could not download the test receipt.");
    }
  };
  const payAgain = () => {
    const upiId = txn.upiId || (txn.bankId === "upi" ? txn.accountNumber : undefined);
    const accountNumber = txn.bankId === "upi" ? undefined : txn.accountNumber;
    setDraft(buildDraftFrom({
      recipientName: txn.beneficiaryName,
      bankId: txn.bankId,
      bankName: txn.bankName,
      ...(upiId ? { upiId } : {}),
      ...(accountNumber ? { accountNumber } : {}),
    }));
    void navigate({ to: "/pay/amount" });
  };
  const openReceipt = () => {
    setReturnView(view === "receipt" ? mode : view);
    setView("receipt");
  };

  return <main className="paytm-page mx-auto min-h-screen max-w-md px-4 pb-28 pt-3" style={{ backgroundColor: settings.paytmConfig.colors.background }}>
    <header className="flex items-center justify-between gap-3"><Link to="/history" aria-label="Back to history" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-card"><ArrowLeft className="h-5 w-5" /></Link><PaytmBrand settings={settings} compact /></header>
    {view === "receipt" && <div className="mt-3"><Button type="button" variant="outline" onClick={() => setView(returnView)}>Back to {returnView === "result" ? "payment result" : "details"}</Button></div>}
    <PaytmPreviewCanvas settings={settings} screen={screen} previewMode={false} transaction={txn} customerName={txn.fromBankName || "Saved sender"} accountName={senderBankName} accountNumber={senderAccount} accountBankName={senderBankName} />
    {view === "result" && extraSlot}
    {view === "result" && failed && <div className={`mt-4 rounded-2xl border bg-card p-4 ${preset.layout === "card" ? "border-2 shadow-md" : ""}`} style={{ borderColor: `${preset.accentColor}40` }}><p className="text-sm font-semibold" style={{ color: preset.accentColor }}>{preset.reason}</p><p className="mt-2 text-xs text-muted-foreground">{preset.supportText}</p>{preset.layout === "support" && <Link to="/alerts" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary"><CircleHelp className="h-4 w-4" />Open support</Link>}</div>}
    {pending && <p className="mt-4 rounded-2xl border bg-card p-4 text-center text-xs text-muted-foreground">This saved status is not a bank confirmation. Viewing the screen does not change it.</p>}
    {view === "details" && <>
      <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)} className="mt-4 flex min-h-11 w-full items-center justify-between rounded-xl border bg-card px-4 text-sm font-semibold">{moreOpen ? "Hide more details" : "More details"}<ArrowRight className={`h-4 w-4 transition-transform ${moreOpen ? "rotate-90" : ""}`} /></button>
      {moreOpen && <div className="mt-2 rounded-xl border bg-card px-4 py-3 text-xs"><p className="font-semibold">Remarks</p><p className="mt-1 whitespace-pre-wrap text-muted-foreground">{txn.note?.trim() || "No remark recorded in this transaction."}</p><p className="mt-3 font-semibold">Saved status</p><p className="mt-1 text-muted-foreground">{txn.status} · viewing this page does not change it.</p></div>}
    </>}
    <div className="mt-4 grid grid-cols-2 gap-2">
      {view === "result" && <Button type="button" variant="outline" onClick={() => setView("details")}><ReceiptText className="h-4 w-4" />Transaction details</Button>}
      {view === "details" && <Button type="button" variant="outline" onClick={() => setView("result")}><ArrowRight className="h-4 w-4" />Payment result</Button>}
      {view !== "receipt" && <Button type="button" variant="outline" onClick={openReceipt}><ReceiptText className="h-4 w-4" />View receipt</Button>}
      <Button type="button" variant="outline" onClick={() => void copy("Transaction ID", txn.txnId)}><Copy className="h-4 w-4" />Copy ID</Button>
      <Button type="button" variant="outline" onClick={() => void copy("Reference", txn.utr)}><Copy className="h-4 w-4" />Copy reference</Button>
      <Button type="button" variant="outline" onClick={() => void download()}><Download className="h-4 w-4" />Download receipt</Button>
      <Button type="button" variant="outline" onClick={() => void share()} disabled={sharing}><Share2 className="h-4 w-4" />{sharing ? "Preparing…" : "Share receipt"}</Button>
      <Button type="button" variant="outline" onClick={payAgain}><RefreshCw className="h-4 w-4" />{failed ? preset.retryLabel : "Pay again"}</Button>
      <Button type="button" onClick={() => void navigate({ to: "/history" })}><ReceiptText className="h-4 w-4" />View history</Button>
    </div>
    <p className="mt-5 rounded-xl border border-dashed px-3 py-3 text-center text-[10px] font-bold leading-relaxed text-muted-foreground">TEST / SIMULATED TRANSACTION · NOT BANK CONFIRMED · No actual bank or UPI transfer was made.</p>
  </main>;
}

export function PaytmRouteHeading({ title, settings }: { title: string; settings: AppSettings }) {
  return <div className="paytm-route-brand" style={{ backgroundColor: settings.paytmConfig.branding.headerBackground || settings.paytmConfig.colors.card }}><div className="px-4 pb-3 pt-2"><PaytmBrand settings={settings} compact /><h1 className="mt-3 text-lg font-bold">{title}</h1></div></div>;
}
