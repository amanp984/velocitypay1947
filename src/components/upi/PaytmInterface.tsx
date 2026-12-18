import { useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, type RefCallback } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, Ban, Bell, Building2, CircleAlert, CircleCheck, CircleHelp, CircleX,
  Clock, Clock3, Copy, CreditCard, Download, House, Landmark, LockKeyhole, OctagonX, QrCode,
  ReceiptText, RefreshCw, ScanLine, Search, Send, Share2, ShieldCheck, TriangleAlert,
  Smartphone, UserRound, UserRoundPlus, Users, Wallet, Zap,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAppSettings, type AppSettings } from "@/lib/app-settings";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { buildDraftFrom, setDraft, setPrimaryAccount, useAccounts, useBeneficiaries, formatINR, maskAccount, type Beneficiary, type MyAccount, type Transaction, useTransactions } from "@/lib/upi-store";
import { maskUpiId, paymentMethodLabel } from "@/lib/upi-recipient";
import { renderReceiptImage, shareReceipt } from "@/lib/receipt-image";
import { getPaytmScreenLayers, isRequiredPaytmDisclosure, type PaytmLayer, type PaytmRoute, type PaytmScreenId } from "@/lib/paytm-config";
import { summarizePaytmMonths } from "@/lib/paytm-history";

const ICONS: Record<string, LucideIcon> = {
  House, Send, QrCode, Clock3, Wallet, UserRound, UserRoundPlus, Users, Smartphone, Zap, Search, Bell, Landmark,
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

function layerStyle(layer: PaytmLayer, settings: AppSettings, screen: PaytmScreenId): CSSProperties {
  const layerFont = layer.fontKey === "system" ? "system-ui, sans-serif" : layer.fontKey === "jakarta" ? "'Plus Jakarta Sans', system-ui, sans-serif" : layer.fontKey === "manrope" ? "Manrope, system-ui, sans-serif" : layer.fontKey === "roboto" ? "Roboto, system-ui, sans-serif" : "Inter, system-ui, sans-serif";
  const shadows: Record<PaytmLayer["shadow"], string> = { none: "none", soft: "0 2px 6px rgba(15,35,60,0.12)", medium: "0 5px 14px rgba(15,35,60,0.18)", strong: "0 9px 24px rgba(15,35,60,0.24)" };
  const homeShortcut = screen === "home" && layer.kind === "button" && !["home.profile", "home.notification", "home.billsViewAll"].includes(layer.id);
  return {
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    width: `${layer.width}%`,
    minHeight: `${Math.max(3, layer.height)}%`,
    zIndex: layer.zIndex,
    color: homeShortcut ? layer.color : layer.kind === "button" ? "#ffffff" : layer.color,
    backgroundColor: homeShortcut ? "transparent" : layer.kind === "card" ? layer.backgroundColor === "transparent" ? settings.paytmConfig.colors.card : layer.backgroundColor : layer.kind === "button" ? settings.paytmConfig.colors.accent : layer.kind === "field" ? settings.paytmConfig.colors.card : layer.backgroundColor,
    borderColor: homeShortcut ? "transparent" : layer.kind === "field" ? `${settings.paytmConfig.colors.text}24` : layer.borderColor,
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

function layerPresentation(layer: PaytmLayer | undefined): CSSProperties {
  if (!layer) return {};
  const shadow: Record<PaytmLayer["shadow"], string> = { none: "none", soft: "0 2px 6px rgba(15,35,60,0.12)", medium: "0 5px 14px rgba(15,35,60,0.18)", strong: "0 9px 24px rgba(15,35,60,0.24)" };
  return {
    color: layer.color,
    fontSize: `${layer.fontSize}px`,
    fontWeight: layer.fontWeight,
    textAlign: layer.align,
    backgroundColor: layer.backgroundColor === "transparent" ? undefined : layer.backgroundColor,
    borderColor: layer.borderColor === "transparent" ? undefined : layer.borderColor,
    borderWidth: layer.borderWidth ? `${layer.borderWidth}px` : undefined,
    borderRadius: `${layer.borderRadius}px`,
    padding: `${layer.padding}px`,
    boxShadow: shadow[layer.shadow],
    transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
  };
}

const CATEGORY_ROUTES: Record<string, PaytmRoute> = {
  UPI: "/pay-anyone",
  Recharge: "/recharge",
  Travel: "/travel",
  Insurance: "/insurance",
  Offers: "/explore",
  Bills: "/recharge",
};

function HomeCategoryChips({ content, previewMode }: { content: string; previewMode: boolean }) {
  const items = content.split("|").map((label) => label.trim()).filter(Boolean);
  return <div className="flex min-w-max items-center gap-2">
    {items.map((label) => {
      const to = CATEGORY_ROUTES[label] ?? "/explore";
      return previewMode
        ? <span key={label} className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-[10px] font-semibold">{label}</span>
        : <Link key={label} to={to} className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-[10px] font-semibold">{label}</Link>;
    })}
  </div>;
}

function HomeOfferCarousel({ content, previewMode }: { content: string; previewMode: boolean }) {
  const offers = content.split("|").map((label) => label.trim()).filter(Boolean);
  return <div className="no-scrollbar flex h-full w-max items-stretch gap-2">
    {offers.map((offer, index) => {
      const card = <span className="flex h-full min-w-[240px] max-w-[280px] items-center rounded-2xl border border-border/70 bg-card/80 px-3 py-2 text-xs font-semibold leading-snug shadow-sm">{offer}</span>;
      return previewMode
        ? <span key={`${index}-${offer}`} className="h-full">{card}</span>
        : <Link key={`${index}-${offer}`} to="/explore" className="h-full">{card}</Link>;
    })}
  </div>;
}

function HomeSearchField({ layer, settings }: { layer: PaytmLayer; settings: AppSettings }) {
  const navigate = useNavigate();
  const beneficiaries = useBeneficiaries();
  const [query, setQuery] = useState("");
  const results = beneficiaries.filter((beneficiary) => `${beneficiary.name} ${beneficiary.accountNumber} ${beneficiary.nickname ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 4);
  const payBeneficiary = (beneficiary: Beneficiary) => {
    const isUpi = beneficiary.bankId === "upi";
    setDraft(buildDraftFrom({
      recipientName: beneficiary.name,
      bankId: beneficiary.bankId,
      bankName: beneficiary.bankName,
      ...(isUpi ? { upiId: beneficiary.accountNumber } : { accountNumber: beneficiary.accountNumber }),
      ...(beneficiary.ifsc ? { ifsc: beneficiary.ifsc } : {}),
      isSavedBeneficiary: true,
      beneficiaryId: beneficiary.id,
    }));
    void navigate({ to: "/pay/amount" });
  };

  return <div className="relative w-full">
    <label className="flex min-h-11 items-center gap-2 rounded-full border bg-card px-3" style={{ borderColor: `${settings.paytmConfig.colors.text}20` }}>
      <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
      <input aria-label="Search contacts to pay" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void navigate({ to: "/pay-anyone" }); }} placeholder={layer.content || "Search contacts to pay"} className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-hidden" />
    </label>
    {query.trim() && <div className="absolute inset-x-0 top-full z-[120] mt-1 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
      {results.map((beneficiary) => <button key={beneficiary.id} type="button" onClick={() => payBeneficiary(beneficiary)} className="flex min-h-11 w-full items-center justify-between gap-3 border-b border-border px-3 py-2 text-left last:border-0">
        <span className="min-w-0"><span className="block truncate text-xs font-semibold">{beneficiary.name}</span><span className="block truncate text-[10px] text-muted-foreground">{beneficiary.bankId === "upi" ? maskUpiId(beneficiary.accountNumber) : `${beneficiary.bankName} · ${maskAccount(beneficiary.accountNumber)}`}</span></span>
        <span className="shrink-0 text-[10px] font-bold text-primary">Pay</span>
      </button>)}
      <button type="button" onClick={() => void navigate({ to: "/pay-anyone" })} className="min-h-10 w-full px-3 text-left text-xs font-semibold text-primary">Search all recipients</button>
    </div>}
  </div>;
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
  const isHome = screen === "home";
  const font = config.typography.fontKey === "system" ? "system-ui, sans-serif" : config.typography.fontKey === "jakarta" ? "'Plus Jakarta Sans', system-ui, sans-serif" : config.typography.fontKey === "manrope" ? "Manrope, system-ui, sans-serif" : config.typography.fontKey === "roboto" ? "Roboto, system-ui, sans-serif" : "Inter, system-ui, sans-serif";
  const rootStyle: CSSProperties = {
    backgroundColor: config.colors.background,
    color: config.colors.text,
    fontFamily: font,
  };
  const previewTxn: Transaction = transaction ?? {
    id: "paytm-preview-only", amount: 845, type: "sent", status: screen === "failed" ? "failed" : screen === "pending" ? "pending" : "success", beneficiaryName: "Preview recipient", accountNumber: "0000123456", bankId: "", bankName: "Preview bank", utr: "TEST-REFERENCE", txnId: "TEST-TRANSACTION", createdAt: 1_798_848_000_000,
  };
  return <div ref={canvasRef} data-testid="paytm-preview-canvas" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} className={`relative mx-auto ${previewMode ? "h-[min(74dvh,740px)] min-h-[500px] max-w-[390px] rounded-[1.7rem] border-4 border-foreground/80 shadow-card" : isHome ? "h-[1450px] min-h-[1450px] max-w-md" : "h-[min(92dvh,960px)] min-h-[720px] max-w-md"} w-full ${isHome && !previewMode ? "overflow-visible" : "overflow-hidden"}`} style={rootStyle}>
    {previewMode && <div className="pointer-events-none absolute inset-x-0 top-0 z-[100] bg-black/75 px-2 py-1 text-center text-[9px] font-bold tracking-wide text-white">ADMIN PREVIEW · TEST DATA ONLY · NOT BANK CONFIRMED</div>}
    {layers.map((layer) => {
      if (!layer.visible) return null;
      const active = selectedId === layer.id;
      const imageUrl = config.branding.logoUrl || settings.appLogoUrl;
      const content = layerValue(layer, settings, balanceValue ?? "₹845.00 · preview", previewTxn, customerName ?? "Preview customer", accountName ?? "Demo bank account", accountNumber ?? "•••• 0000", accountBankName ?? "Demo bank");
      const homeShortcut = isHome && layer.kind === "button" && !["home.profile", "home.notification", "home.billsViewAll"].includes(layer.id);
      const homeCategories = isHome && layer.id === "home.categories";
      const homePromo = isHome && layer.id === "home.promo";
      const homeSearch = isHome && layer.id === "home.search" && !previewMode;
      const inner = layer.kind === "image"
        ? imageUrl ? <img src={imageUrl} alt="App logo preview" className="h-full w-full object-contain" /> : <Icon name={layer.iconName} size={layer.iconSize} />
        : layer.kind === "icon" ? <Icon name={layer.iconName} size={layer.iconSize} />
          : homeSearch ? <HomeSearchField layer={layer} settings={settings} />
          : homeCategories ? <HomeCategoryChips content={layer.content} previewMode={previewMode} />
          : homePromo ? <HomeOfferCarousel content={layer.content} previewMode={previewMode} />
          : isHome && layer.id === "home.postpaid" ? <span className="flex min-w-0 flex-col items-start gap-1 text-left leading-tight"><span className="font-bold">{content.split("|")[0] ?? content}</span><span className="text-[10px] font-medium opacity-70">{content.split("|")[1] ?? ""}</span></span>
          : homeShortcut ? <span className="flex min-w-0 flex-col items-center justify-center gap-1.5 text-center leading-tight"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${config.colors.accent} 12%, white)`, color: config.colors.accent }}><Icon name={layer.iconName} size={layer.iconSize} /></span><span className="max-w-full break-words">{content}</span></span>
          : isHome && layer.id === "home.profile" ? <span className="flex min-w-0 items-center justify-center truncate text-center">{content}</span>
          : isHome && layer.id === "home.notification" ? <span className="grid h-9 w-9 place-items-center rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${config.colors.accent} 12%, white)`, color: config.colors.accent }}><Icon name={layer.iconName} size={18} /></span>
          : isHome && layer.id === "home.billsViewAll" ? <span className="flex items-center justify-end gap-1 text-primary"><span>{content}</span><Icon name="ArrowRight" size={12} /></span>
          : <span className="flex min-w-0 items-center justify-center gap-1.5 break-words leading-tight">
            {(layer.kind === "button" || layer.kind === "field") && <Icon name={layer.iconName} size={Math.min(18, layer.iconSize)} />}
            {content}
          </span>;
      const requiredDisclosure = isRequiredPaytmDisclosure(layer.id);
      const className = `absolute flex items-center ${homeCategories || homePromo ? "justify-start overflow-x-auto overflow-y-hidden no-scrollbar" : "overflow-hidden"} border ${layer.kind === "field" ? "border-solid" : "border-transparent"} ${onSelect && !layer.locked && !requiredDisclosure ? "cursor-move touch-none" : ""} ${active ? "outline outline-2 outline-offset-1 outline-primary" : ""}`;
      const style = layerStyle(layer, settings, screen);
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
  return <main className="paytm-page mx-auto min-h-[1450px] max-w-md pb-28" style={{ backgroundColor: settings.paytmConfig.colors.background }}>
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

export function PaytmProfileScreen({ settings }: { settings: AppSettings }) {
  const accounts = useAccounts().filter((account) => account.isActive !== false);
  const primary = accounts.find((account) => account.isPrimary) ?? accounts[0];
  const layers = getPaytmScreenLayers(settings.paytmConfig, "profile");
  const layer = (id: string) => layers.find((item) => item.id === id);
  const visible = (id: string) => layer(id)?.visible !== false;
  const profileName = primary?.holderName || "Account holder";
  const accountName = primary?.bankName || "No linked account";
  const header = layer("profile.header");
  const nameLayer = layer("profile.name");
  const qrIcon = layer("profile.qrIcon");
  const qrTitle = layer("profile.qrTitle");
  const qrStatus = layer("profile.qrStatus");
  const linkedTitle = layer("profile.linkedTitle");
  const shareLayer = layer("profile.share");
  const manageLayer = layer("profile.manage");
  const alertsLayer = layer("profile.alerts");
  const statementLayer = layer("profile.statement");
  const disclosure = layer("profile.notice");
  const [sharing, setSharing] = useState(false);

  const shareProfile = async () => {
    if (sharing) return;
    setSharing(true);
    const text = `${profileName}\n${settings.paytmConfig.branding.displayName || settings.appName} demo profile\nNo verified UPI receiving address is connected.`;
    try {
      if (navigator.share) await navigator.share({ title: `${profileName} · profile`, text });
      else {
        await navigator.clipboard.writeText(text);
        toast.success("Profile details copied");
      }
    } catch {
      toast.error("Could not share profile details.");
    } finally {
      setSharing(false);
    }
  };

  const settingLink = (item: PaytmLayer | undefined, to: PaytmRoute) => item?.visible === false ? null : <Link to={to} key={item?.id ?? to} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold" style={{ ...layerPresentation(item), color: item?.color ?? settings.paytmConfig.colors.text }}><span className="flex min-w-0 items-center gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${settings.paytmConfig.colors.accent} 12%, white)`, color: settings.paytmConfig.colors.accent }}><Icon name={item?.iconName ?? "ArrowRight"} size={18} /></span><span className="truncate">{item?.content ?? "Open"}</span></span><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" /></Link>;

  return <main className="paytm-page mx-auto min-h-screen max-w-md px-4 pb-28 pt-4" style={{ backgroundColor: settings.paytmConfig.colors.background, color: settings.paytmConfig.colors.text }}>
    <header className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
      <Link to="/" aria-label="Back to Home" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted"><ArrowLeft className="h-4 w-4" /></Link>
      <div className="min-w-0 flex-1"><PaytmBrand settings={settings} compact />{header?.visible !== false && <h1 className="mt-3 truncate text-lg font-bold" style={layerPresentation(header)}>{header?.content ?? "My QR & Profile"}</h1>}</div>
    </header>

    <section className="mt-4 rounded-3xl border border-border bg-card p-5 text-center shadow-sm">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${settings.paytmConfig.colors.accent} 12%, white)`, color: settings.paytmConfig.colors.accent }}><span className="text-lg font-bold">{profileName.split(/\s+/).map((part) => part[0] ?? "").slice(0, 2).join("").toUpperCase() || "A"}</span></div>
      {visible("profile.name") && <h2 className="mt-3 text-lg font-bold" style={layerPresentation(nameLayer)}>{profileName}</h2>}
      {visible("profile.account") && <p className="mt-1 text-xs text-muted-foreground" style={layerPresentation(layer("profile.account"))}>{accountName}{primary ? ` · ${maskAccount(primary.accountNumber)}` : ""}</p>}

      <div className="mx-auto mt-5 grid min-h-48 w-full max-w-[240px] place-items-center rounded-2xl border border-dashed border-border bg-muted/40 p-4">
        {qrIcon?.visible !== false && <Icon name={qrIcon?.iconName ?? "QrCode"} size={Math.min(80, qrIcon?.iconSize ?? 72)} className="text-primary" />}
        {qrTitle?.visible !== false && <p className="mt-3 text-sm font-bold" style={layerPresentation(qrTitle)}>{qrTitle?.content ?? "Receive by UPI QR"}</p>}
        {qrStatus?.visible !== false && <p className="mt-2 text-xs leading-relaxed text-muted-foreground" style={layerPresentation(qrStatus)}>{qrStatus?.content ?? "No UPI receive address is connected in this demo."}</p>}
      </div>
      {shareLayer?.visible !== false && <Button type="button" variant="outline" disabled={sharing} onClick={() => void shareProfile()} className="mt-4 min-h-11 w-full rounded-full" style={{ color: shareLayer?.color ?? settings.paytmConfig.colors.accent, borderColor: `${settings.paytmConfig.colors.accent}55` }}><Share2 className="h-4 w-4" />{sharing ? "Sharing…" : shareLayer?.content ?? "Share profile"}</Button>}
    </section>

    <section className="mt-5">
      {linkedTitle?.visible !== false && <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-sm font-bold" style={layerPresentation(linkedTitle)}>{linkedTitle?.content ?? "Linked bank accounts"}</h2><Link to="/manage-accounts" className="text-xs font-semibold text-primary">Manage</Link></div>}
      {accounts.length ? <ul className="no-scrollbar flex gap-3 overflow-x-auto pb-2">{accounts.map((account) => <PaytmAccountCard key={account.id} account={account} active={account.id === primary?.id} />)}</ul> : <p className="rounded-2xl border border-dashed border-border bg-card p-5 text-center text-sm text-muted-foreground">No linked bank accounts are available.</p>}
    </section>

    <section className="mt-5 space-y-2">
      <h2 className="px-1 text-sm font-bold">Settings</h2>
      {settingLink(manageLayer, "/manage-accounts")}
      {settingLink(alertsLayer, "/alerts")}
      {settingLink(statementLayer, "/statement")}
    </section>
    {disclosure?.visible !== false && <p className="mt-5 rounded-xl border border-dashed border-border px-3 py-3 text-center text-[10px] font-bold leading-relaxed text-muted-foreground">{disclosure?.content ?? "Profile QR is not a bank-confirmed payment destination."}</p>}
  </main>;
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

const HISTORY_FILTERS = ["Success", "Pending", "Processing", "Failed", "Incomplete"] as const;
const HISTORY_CATEGORIES = ["All", "UPI", "Bank Transfer", "Sent", "Received"] as const;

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
  const accounts = useAccounts().filter((account) => account.isActive !== false);
  const primary = accounts.find((account) => account.isPrimary) ?? accounts[0];
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<(typeof HISTORY_FILTERS)[number] | null>(null);
  const [category, setCategory] = useState<string>("All");
  const txns = transactions ?? storedTransactions;
  const layers = getPaytmScreenLayers(settings.paytmConfig, "history");
  const layer = (id: string) => layers.find((item) => item.id === id);
  const filtered = txns.filter((txn) => {
    const text = `${txn.beneficiaryName} ${txn.bankName} ${txn.txnId} ${txn.utr} ${txn.upiId ?? ""} ${txn.accountNumber ?? ""}`.toLowerCase();
    const matchesText = text.includes(query.toLowerCase());
    const matchesFilter = !activeFilter || txn.status === activeFilter.toLowerCase();
    const matchesCategory = category === "All"
      || (category === "UPI" && (!!txn.upiId || txn.bankId === "upi"))
      || (category === "Bank Transfer" && !txn.upiId && txn.bankId !== "upi")
      || (category === "Sent" && txn.type === "sent")
      || (category === "Received" && txn.type === "received");
    return matchesText && matchesFilter && matchesCategory;
  });
  const months = summarizePaytmMonths(filtered);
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
      <div className="mt-4 flex items-center justify-between gap-3"><h1 className="min-w-0 truncate text-xl font-bold" style={layerPresentation(layer("history.header"))}>{layer("history.header")?.content ?? "Transaction history"}</h1><div className="flex shrink-0 items-center gap-2"><Link to="/statement" className="text-xs font-semibold text-primary">Statement</Link><Button type="button" size="sm" variant="outline" onClick={downloadStatement}><Download className="h-4 w-4" />CSV</Button></div></div>
    </header>
    {layer("history.balance")?.visible !== false && primary && <section className="mx-4 mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm" style={layerPresentation(layer("history.balance"))}>
      <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs text-muted-foreground">{layer("history.balance")?.content ?? "Balance & account information · demo"}</p><p className="mt-1 truncate text-sm font-bold">{primary.bankName}</p><p className="mt-1 text-[11px] text-muted-foreground">{primary.holderName} · {maskAccount(primary.accountNumber)}</p></div><Link to="/balance" className="shrink-0 text-xs font-semibold text-primary">Accounts</Link></div>
      <p className="mt-3 text-xl font-bold tabular-nums">{formatINR(primary.balance)} <span className="text-[10px] font-medium text-muted-foreground">saved demo balance</span></p>
    </section>}

    {layer("history.monthly")?.visible !== false && <section className="mt-4 px-4">
      <h2 className="text-sm font-bold" style={layerPresentation(layer("history.monthly"))}>{layer("history.monthly")?.content ?? "Monthly totals · saved test records"}</h2>
      {months.length ? <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1">{months.map((month) => <article key={month.key} className="min-w-[220px] rounded-2xl border border-border bg-card p-3">
        <h3 className="text-xs font-bold">{month.label}</h3><p className="mt-1 text-[10px] text-muted-foreground">{month.count} saved record{month.count === 1 ? "" : "s"} · all saved statuses</p>
        <div className="mt-3 grid grid-cols-2 gap-2"><div><p className="text-[9px] text-muted-foreground">Debits · test</p><p className="text-xs font-bold tabular-nums">{formatINR(month.debits)}</p></div><div><p className="text-[9px] text-muted-foreground">Credits · test</p><p className="text-xs font-bold tabular-nums">{formatINR(month.credits)}</p></div></div>
        <p className="mt-2 border-t border-border pt-2 text-[10px] font-semibold text-muted-foreground">Total saved amounts: {formatINR(month.total)}</p>
      </article>)}</div> : <p className="mt-2 rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">Monthly totals appear when saved test transactions are available.</p>}
    </section>}

    <section className="mt-4 px-4">
      <label className="flex items-center gap-2 rounded-xl border bg-card px-3" style={{ borderColor: `${settings.paytmConfig.colors.text}22` }}><Search className="h-4 w-4 shrink-0 text-muted-foreground" /><input aria-label="Search transactions" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={layer("history.search")?.content ?? "Search transactions"} className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-hidden" /></label>
      {layer("history.categories")?.visible !== false && <><h2 className="mt-4 text-xs font-bold uppercase tracking-wide text-muted-foreground" style={layerPresentation(layer("history.categories"))}>{layer("history.categories")?.content ?? "Filter by"}</h2>
      <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">{HISTORY_CATEGORIES.map((item) => <Button key={item} type="button" size="sm" variant={category === item ? "default" : "outline"} aria-pressed={category === item} onClick={() => setCategory(item)} className="shrink-0" style={category === item ? { backgroundColor: settings.paytmConfig.colors.accent, borderColor: settings.paytmConfig.colors.accent } : undefined}>{item}</Button>)}</div></>}
      <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">{HISTORY_FILTERS.map((filter) => <Button key={filter} type="button" size="sm" variant={activeFilter === filter ? "default" : "outline"} aria-pressed={activeFilter === filter} onClick={() => setActiveFilter(activeFilter === filter ? null : filter)} className="shrink-0" style={activeFilter === filter ? { backgroundColor: settings.paytmConfig.colors.accent, borderColor: settings.paytmConfig.colors.accent } : undefined}>{filter}</Button>)}</div>
    </section>

    {layer("history.notice")?.visible !== false && <p className="mt-4 border-y border-border px-4 py-2 text-center text-[10px] font-bold tracking-wide text-muted-foreground">{layer("history.notice")?.content ?? "SIMULATED TRANSACTIONS · NOT BANK CONFIRMED"}</p>}
    {months.length ? months.map((month) => <section key={month.key} className="mt-4">
      <div className="flex items-center justify-between gap-2 border-y border-border bg-card px-4 py-3"><h2 className="text-sm font-bold">{month.label}</h2><span className="text-right text-[10px] text-muted-foreground">{month.count} record{month.count === 1 ? "" : "s"} · {formatINR(month.total)} total</span></div>
      <ul>{month.transactions.map((txn) => <TransactionRow key={txn.id} txn={txn} settings={settings} />)}</ul>
    </section>) : <p className="px-5 py-16 text-center text-sm text-muted-foreground">{query || activeFilter || category !== "All" ? "No transactions match these filters." : "No saved test transactions yet."}</p>}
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
  const layers = getPaytmScreenLayers(settings.paytmConfig, screen);
  const layer = (id: string) => layers.find((item) => item.id === id);
  const savedStatus = `${txn.status[0]?.toUpperCase() ?? ""}${txn.status.slice(1)} · test`;
  const dateTime = new Date(txn.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const recipientAccount = txn.accountNumber ? maskAccount(txn.accountNumber) : txn.upiId ? maskUpiId(txn.upiId) : "Not in saved record";
  const statusTitle = failed ? layer("failure.title")?.content ?? preset.statusTitle : pending ? layer("pending.title")?.content ?? "Payment pending · test" : layer("success.title")?.content ?? "Payment successful · test";
  const statusIcon = failed ? layer("failure.icon") : pending ? layer("pending.icon") : layer("success.icon");
  const details = [
    { id: "details.recipient", label: layer("details.recipient")?.label ?? "Recipient", value: txn.beneficiaryName },
    { id: "details.bank", label: layer("details.bank")?.label ?? "Recipient bank", value: txn.bankName || "Not in saved record" },
    { id: "details.account", label: layer("details.account")?.label ?? "Recipient account / UPI", value: recipientAccount },
    { id: "details.senderBank", label: layer("details.senderBank")?.label ?? "Sender bank", value: senderBankName },
    { id: "details.senderAccount", label: layer("details.senderAccount")?.label ?? "Sender account", value: senderAccount },
    { id: "details.dateTime", label: layer("details.dateTime")?.label ?? "Date & time", value: dateTime },
    { id: "details.paymentMethod", label: layer("details.paymentMethod")?.label ?? "Payment method", value: `${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · test` },
    { id: "details.reference", label: layer("details.reference")?.label ?? "Reference number", value: txn.utr || "—" },
    { id: "details.transactionId", label: layer("details.transactionId")?.label ?? "Transaction ID", value: txn.txnId || "—" },
  ];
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

  return <main className="paytm-page mx-auto min-h-screen max-w-md px-4 pb-28 pt-4" style={{ backgroundColor: settings.paytmConfig.colors.background, color: settings.paytmConfig.colors.text }}>
    <header className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3"><Link to="/history" aria-label="Back to history" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted"><ArrowLeft className="h-4 w-4" /></Link><PaytmBrand settings={settings} compact /></header>
    {view === "receipt" && <div className="mt-3"><Button type="button" variant="outline" onClick={() => setView(returnView)}>Back to {returnView === "result" ? "payment result" : "details"}</Button></div>}

    <section className="mt-4 rounded-3xl border border-border bg-card p-5 text-center shadow-sm">
      {view === "receipt" && <p className="mb-4 text-xs font-bold uppercase tracking-wide text-muted-foreground">{settings.paytmConfig.branding.displayName || settings.appName} · Test receipt</p>}
      {view === "result" && statusIcon?.visible !== false && <span className="mx-auto grid h-16 w-16 place-items-center rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${failed ? preset.accentColor : pending ? settings.paytmConfig.colors.warning : settings.paytmConfig.colors.success} 12%, white)`, color: failed ? preset.accentColor : pending ? settings.paytmConfig.colors.warning : settings.paytmConfig.colors.success }}><Icon name={statusIcon?.iconName ?? (failed ? "CircleX" : pending ? "Clock3" : "CircleCheck")} size={statusIcon?.iconSize ?? 42} /></span>}
      {view !== "receipt" && <p className="mt-3 text-sm font-bold" style={layerPresentation(view === "result" ? layer(failed ? "failure.title" : pending ? "pending.title" : "success.title") : layer("details.header"))}>{view === "result" ? statusTitle : layer("details.header")?.content ?? "Transaction details"}</p>}
      {view === "receipt" && <p className="text-sm font-bold" style={layerPresentation(layer("receipt.status"))}>{savedStatus}</p>}
      <p className="mt-2 text-3xl font-bold tabular-nums" style={layerPresentation(view === "receipt" ? layer("receipt.amount") : layer(failed ? "failure.amount" : pending ? "pending.amount" : "success.amount"))}>{formatINR(txn.amount)}</p>
      <p className="mt-2 truncate text-sm font-semibold" style={layerPresentation(view === "receipt" ? layer("receipt.recipient") : layer(failed ? "failure.savedStatus" : pending ? "pending.savedStatus" : "success.savedStatus"))}>{txn.beneficiaryName}</p>
      <p className="mt-1 text-xs text-muted-foreground">{dateTime}</p>
      {view === "result" && <p className="mt-2 text-xs font-semibold text-muted-foreground">Saved outcome: {savedStatus}</p>}
    </section>

    {view === "result" && extraSlot}
    {view === "result" && failed && <div className={`mt-4 rounded-2xl border bg-card p-4 ${preset.layout === "card" ? "border-2 shadow-md" : ""}`} style={{ borderColor: `${preset.accentColor}40` }}><p className="text-sm font-semibold" style={{ color: preset.accentColor }}>{layer("failure.reason")?.content ?? preset.reason}</p><p className="mt-2 text-xs text-muted-foreground">{preset.supportText}</p>{preset.layout === "support" && <Link to="/alerts" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary"><CircleHelp className="h-4 w-4" />Open support</Link>}</div>}
    {view === "result" && pending && <p className="mt-4 rounded-2xl border border-dashed border-border bg-card p-4 text-center text-xs text-muted-foreground">This saved status is pending or processing, not a bank confirmation. Viewing this screen does not change it.</p>}

    {view === "details" && <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
      <h2 className="border-b border-border px-4 py-3 text-sm font-bold">Transfer details · saved record</h2>
      <dl className="divide-y divide-border px-4">{details.map((item) => layer(item.id)?.visible === false ? null : <div key={item.id} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-3 py-3 text-xs"><dt className="text-muted-foreground" style={layerPresentation(layer(item.id))}>{item.label}</dt><dd className="min-w-0 break-words text-right font-semibold" style={layerPresentation(layer(item.id))}>{item.value}</dd></div>)}</dl>
      <button type="button" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)} className="flex min-h-11 w-full items-center justify-between border-t border-border px-4 text-sm font-semibold">{moreOpen ? "Hide more details" : "More details"}<ArrowRight className={`h-4 w-4 transition-transform ${moreOpen ? "rotate-90" : ""}`} /></button>
      {moreOpen && <div className="border-t border-border px-4 py-3 text-xs"><p className="font-semibold">Remarks</p><p className="mt-1 whitespace-pre-wrap text-muted-foreground">{txn.note?.trim() || "No remark recorded in this transaction."}</p><p className="mt-3 font-semibold">Saved status</p><p className="mt-1 text-muted-foreground">{savedStatus} · viewing this page does not change it.</p></div>}
    </section>}

    {view === "receipt" && <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card px-4">
      {[
        [layer("receipt.bank")?.label ?? "Recipient bank", txn.bankName || "Not in saved record"],
        [layer("receipt.account")?.label ?? "Recipient account / UPI", recipientAccount],
        [layer("receipt.senderBank")?.label ?? "Sender bank", senderBankName],
        [layer("receipt.senderAccount")?.label ?? "Sender account", senderAccount],
        [layer("receipt.paymentMethod")?.label ?? "Payment method", `${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · test`],
        [layer("receipt.reference")?.label ?? "Reference", txn.utr || "—"],
        [layer("receipt.transactionId")?.label ?? "Transaction ID", txn.txnId || "—"],
      ].map(([label, value], index) => <div key={`${label}-${index}`} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-3 border-b border-border py-3 text-xs last:border-0"><span className="text-muted-foreground">{label}</span><span className="break-words text-right font-semibold">{value}</span></div>)}
      {layer("receipt.disclosure")?.visible !== false && <div className="border-t border-border py-3 text-center text-[10px] font-bold leading-relaxed text-muted-foreground"><p>{layer("receipt.disclosure")?.content ?? "TEST RECEIPT · NOT BANK CONFIRMED"}</p><p className="mt-1">No actual bank or UPI transfer was made.</p></div>}
    </section>}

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
    {view !== "receipt" && <div className="mt-5 rounded-xl border border-dashed border-border px-3 py-3 text-center text-[10px] font-bold leading-relaxed text-muted-foreground"><p>{layer(screen === "failed" ? "failure.disclosure" : screen === "pending" ? "pending.notice" : screen === "success" ? "success.notice" : "details.notice")?.content ?? "TEST / SIMULATED TRANSACTION · NOT BANK CONFIRMED"}</p><p className="mt-1">No actual bank or UPI transfer was made.</p></div>}
  </main>;
}

export function PaytmRouteHeading({ title, settings }: { title: string; settings: AppSettings }) {
  return <div className="paytm-route-brand" style={{ backgroundColor: settings.paytmConfig.branding.headerBackground || settings.paytmConfig.colors.card }}><div className="px-4 pb-3 pt-2"><PaytmBrand settings={settings} compact /><h1 className="mt-3 text-lg font-bold">{title}</h1></div></div>;
}
