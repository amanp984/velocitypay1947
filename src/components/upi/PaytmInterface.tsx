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
import { getBankByName } from "@/lib/banks";
import { useAccounts, formatINR, maskAccount, type Transaction, useTransactions } from "@/lib/upi-store";
import { maskUpiId, paymentMethodLabel } from "@/lib/upi-recipient";
import { shareReceipt } from "@/lib/receipt-image";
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

function layerValue(layer: PaytmLayer, settings: AppSettings, balanceValue?: string, txn?: Transaction) {
  switch (layer.binding) {
    case "appName": return settings.paytmConfig.branding.displayName || settings.appName;
    case "balance": return balanceValue ?? "Demo balance unavailable";
    case "recipient": return txn?.beneficiaryName || layer.content;
    case "amount": return txn ? formatINR(txn.amount) : layer.content;
    case "bank": return txn?.bankName || layer.content;
    case "account": return txn?.accountNumber ? maskAccount(txn.accountNumber) : txn?.upiId ? maskUpiId(txn.upiId) : layer.content;
    case "reference": return txn?.utr || "—";
    case "transactionId": return txn?.txnId || "—";
    case "dateTime": return txn ? new Date(txn.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : layer.content;
    case "status": return txn ? `${txn.status[0]?.toUpperCase() ?? ""}${txn.status.slice(1)} · test` : layer.content;
    case "paymentMethod": return txn ? `${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · test` : layer.content;
    default: return layer.content;
  }
}

function layerStyle(layer: PaytmLayer, settings: AppSettings): CSSProperties {
  const layerFont = layer.fontKey === "system" ? "system-ui, sans-serif" : layer.fontKey === "jakarta" ? "'Plus Jakarta Sans', system-ui, sans-serif" : layer.fontKey === "manrope" ? "Manrope, system-ui, sans-serif" : layer.fontKey === "roboto" ? "Roboto, system-ui, sans-serif" : "Inter, system-ui, sans-serif";
  return {
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    width: `${layer.width}%`,
    minHeight: `${Math.max(3, layer.height)}%`,
    zIndex: layer.zIndex,
    color: layer.kind === "button" ? "#ffffff" : layer.color,
    backgroundColor: layer.kind === "card" ? layer.backgroundColor === "transparent" ? settings.paytmConfig.colors.card : layer.backgroundColor : layer.kind === "button" ? settings.paytmConfig.colors.accent : layer.kind === "field" ? settings.paytmConfig.colors.card : layer.backgroundColor,
    borderColor: layer.kind === "field" ? `${settings.paytmConfig.colors.text}24` : layer.borderColor,
    borderRadius: `${layer.borderRadius}px`,
    padding: `${layer.padding}px`,
    margin: `${layer.margin}px`,
    fontSize: `${layer.fontSize}px`,
    fontFamily: layerFont,
    fontWeight: layer.fontWeight,
    textAlign: layer.align,
    boxSizing: "border-box",
  };
}

export function PaytmPreviewCanvas({
  settings,
  screen,
  previewMode = true,
  balanceValue,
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
  return <div ref={canvasRef} data-testid="paytm-preview-canvas" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} className="relative mx-auto h-[min(74dvh,740px)] min-h-[500px] w-full max-w-[390px] overflow-hidden rounded-[1.7rem] border-4 border-foreground/80 shadow-card" style={rootStyle}>
    {previewMode && <div className="pointer-events-none absolute inset-x-0 top-0 z-[100] bg-black/75 px-2 py-1 text-center text-[9px] font-bold tracking-wide text-white">ADMIN PREVIEW · TEST DATA ONLY · NOT BANK CONFIRMED</div>}
    {layers.map((layer) => {
      if (!layer.visible) return null;
      const active = selectedId === layer.id;
      const imageUrl = config.branding.logoUrl || settings.appLogoUrl;
      const content = layerValue(layer, settings, balanceValue ?? "₹845.00 · preview", previewTxn);
      const inner = layer.kind === "image"
        ? imageUrl ? <img src={imageUrl} alt="App logo preview" className="h-full w-full object-contain" /> : <Icon name={layer.iconName} size={layer.iconSize} />
        : layer.kind === "icon" ? <Icon name={layer.iconName} size={layer.iconSize} />
          : <span className="flex min-w-0 items-center justify-center gap-1.5 break-words leading-tight">
            {(layer.kind === "button" || layer.kind === "field") && <Icon name={layer.iconName} size={Math.min(18, layer.iconSize)} />}
            {content}
          </span>;
      const requiredDisclosure = isRequiredPaytmDisclosure(layer.id);
      const className = `absolute flex items-center overflow-hidden border ${layer.kind === "field" ? "border-solid" : layer.kind === "card" ? "border-transparent shadow-sm" : "border-transparent"} ${onSelect && !layer.locked && !requiredDisclosure ? "cursor-move touch-none" : ""} ${active ? "outline outline-2 outline-offset-1 outline-primary" : ""}`;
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
    <PaytmPreviewCanvas settings={settings} screen="home" previewMode={false} balanceValue={balanceValue} />
    <div className="sr-only" aria-live="polite">Current demo balance: {balanceValue}</div>
  </main>;
}

const HISTORY_FILTERS = ["Sent", "Received", "Success", "Pending", "Processing", "Failed"] as const;

function TransactionRow({ txn, settings }: { txn: Transaction; settings: AppSettings }) {
  const bank = getBankByName(txn.bankName);
  const statusText = txn.status === "success" ? "Successful · test" : `${txn.status[0]?.toUpperCase() ?? ""}${txn.status.slice(1)} · test`;
  return <li>
    <Link to="/history/$txnId" params={{ txnId: txn.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-4" style={{ borderColor: `${settings.paytmConfig.colors.text}15` }}>
      <span className="flex min-w-0 items-center gap-3">
        {bank?.logoUrl ? <img src={bank.logoUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-contain" /> : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"><Icon name={txn.type === "received" ? "ArrowLeft" : "Send"} /></span>}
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
      <div className="mt-4 flex items-center justify-between gap-3"><h1 className="text-xl font-bold">Transaction history</h1><Button type="button" size="sm" variant="outline" onClick={downloadStatement}><Download className="h-4 w-4" />Statement</Button></div>
      <label className="mt-3 flex items-center gap-2 rounded-xl border bg-background px-3" style={{ borderColor: `${settings.paytmConfig.colors.text}22` }}><Search className="h-4 w-4 text-muted-foreground" /><input aria-label="Search transactions" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search transactions" className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-hidden" /></label>
      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">{HISTORY_FILTERS.map((filter) => <Button key={filter} type="button" size="sm" variant={activeFilter === filter ? "default" : "outline"} aria-pressed={activeFilter === filter} onClick={() => setActiveFilter(activeFilter === filter ? null : filter)} className="shrink-0">{filter}</Button>)}</div>
    </header>
    <p className="border-b px-4 py-2 text-center text-[10px] font-bold tracking-wide text-muted-foreground">SIMULATED TRANSACTIONS · NOT BANK CONFIRMED</p>
    {filtered.length ? <ul>{filtered.map((txn) => <TransactionRow key={txn.id} txn={txn} settings={settings} />)}</ul> : <p className="px-5 py-16 text-center text-sm text-muted-foreground">{query ? "No transactions match your search." : "No saved test transactions yet."}</p>}
  </main>;
}

function statusLabel(txn: Transaction) {
  if (txn.status === "success") return "Successful · test";
  if (txn.status === "processing" || txn.status === "pending") return "Pending · test";
  if (txn.status === "incomplete") return "Incomplete · test";
  return "Failed · test";
}

export function PaytmTransactionScreen({ settings, txn, receipt = false, extraSlot }: { settings: AppSettings; txn: Transaction; receipt?: boolean; extraSlot?: ReactNode }) {
  const navigate = useNavigate();
  const [sharing, setSharing] = useState(false);
  const failed = txn.status === "failed" || txn.status === "incomplete";
  const pending = txn.status === "pending" || txn.status === "processing";
  const preset = settings.paytmConfig.failurePresets[settings.paytmConfig.activeFailurePreset];
  const when = new Date(txn.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const maskedRecipient = txn.upiId ? maskUpiId(txn.upiId) : txn.accountNumber ? maskAccount(txn.accountNumber) : "—";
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
  const banner = failed ? preset.statusTitle : pending ? "Payment pending" : receipt ? "Test receipt" : "Payment successful";
  const statusColor = failed ? preset.accentColor : pending ? settings.paytmConfig.colors.warning : settings.paytmConfig.colors.success;
  const details = [
    ["Recipient", txn.beneficiaryName || "—"],
    ["Bank", txn.bankName || "—"],
    ["Account / UPI", maskedRecipient],
    ["Transaction ID", txn.txnId || "—"],
    ["Reference", txn.utr || "—"],
    ["Payment method", paymentMethodLabel(txn.paymentMethod, txn.upiId)],
    ["Date & time", when],
    ["Status", statusLabel(txn)],
  ];
  return <main className="paytm-page mx-auto min-h-screen max-w-md px-4 pb-28 pt-3" style={{ backgroundColor: settings.paytmConfig.colors.background }}>
    <header className="flex items-center gap-3"><Link to="/history" aria-label="Back to history" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-card"><ArrowLeft className="h-5 w-5" /></Link><PaytmBrand settings={settings} compact /></header>
    <section className="mt-5 overflow-hidden rounded-3xl bg-card shadow-sm" style={{ borderRadius: `${settings.paytmConfig.layout.cardRadius}px` }}>
      <div className={`px-5 text-white ${failed && preset.layout === "compact" ? "py-4 text-left" : failed && preset.layout === "banner" ? "py-5 text-left" : "py-6 text-center"}`} style={{ backgroundColor: statusColor }}>
        <Icon name={failed ? preset.iconName : pending ? "Clock3" : "CircleCheck"} size={38} />
        <h1 className="mt-2 text-lg font-bold">{banner}</h1>
        <p className="mt-1 text-xs opacity-90">{statusLabel(txn)}</p>
        <p className="mt-4 text-3xl font-bold tabular-nums">{txn.type === "received" ? "+" : "−"}{formatINR(txn.amount)}</p>
        <p className="mt-2 text-sm">{txn.beneficiaryName}</p>
      </div>
      <div className="space-y-0 px-4 py-2">
        {details.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3 border-b py-3 last:border-0" style={{ borderColor: `${settings.paytmConfig.colors.text}12` }}>
          <span className="text-xs text-muted-foreground">{label}</span><span className="break-all text-right text-xs font-semibold">{value}</span>
        </div>)}
      </div>
    </section>
    {extraSlot}
    {failed && preset.layout === "steps" && <ol className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border bg-card p-3 text-center text-[10px]"><li className="font-semibold text-success">Details reviewed</li><li className="font-semibold" style={{ color: preset.accentColor }}>Test failed</li><li className="text-muted-foreground">No bank transfer</li></ol>}
    {failed && <div className={`mt-4 rounded-2xl border bg-card p-4 ${preset.layout === "card" ? "border-2 shadow-md" : ""}`} style={{ borderColor: `${preset.accentColor}40` }}><p className="text-sm font-semibold" style={{ color: preset.accentColor }}>{preset.reason}</p><p className="mt-2 text-xs text-muted-foreground">{preset.supportText}</p>{preset.layout === "support" && <Link to="/alerts" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary"><CircleHelp className="h-4 w-4" />Open support</Link>}</div>}
    {pending && <p className="mt-4 rounded-2xl border bg-card p-4 text-center text-xs text-muted-foreground">This is a saved demo status, not a bank confirmation. No status is changed by viewing this screen.</p>}
    <div className="mt-4 grid grid-cols-2 gap-2">
      <Button type="button" variant="outline" onClick={() => void copy("Transaction ID", txn.txnId)}><Copy className="h-4 w-4" />Copy ID</Button>
      <Button type="button" variant="outline" onClick={() => void share()} disabled={sharing}><Share2 className="h-4 w-4" />{sharing ? "Preparing…" : "Share receipt"}</Button>
      {failed && <Button type="button" variant="outline" onClick={() => void navigate({ to: "/pay-anyone" })}><RefreshCw className="h-4 w-4" />{preset.retryLabel}</Button>}
      <Button type="button" onClick={() => void navigate({ to: "/history" })}><ReceiptText className="h-4 w-4" />View history</Button>
    </div>
    <p className="mt-5 rounded-xl border border-dashed px-3 py-3 text-center text-[10px] font-bold leading-relaxed text-muted-foreground">TEST / SIMULATED TRANSACTION · NOT BANK CONFIRMED · No actual bank or UPI transfer was made.</p>
  </main>;
}

export function PaytmRouteHeading({ title, settings }: { title: string; settings: AppSettings }) {
  return <div className="paytm-route-brand" style={{ backgroundColor: settings.paytmConfig.branding.headerBackground || settings.paytmConfig.colors.card }}><div className="px-4 pb-3 pt-2"><PaytmBrand settings={settings} compact /><h1 className="mt-3 text-lg font-bold">{title}</h1></div></div>;
}
