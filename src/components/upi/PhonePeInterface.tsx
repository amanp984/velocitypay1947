import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  Clock3,
  Copy,
  Download,
  Eye,
  Fingerprint,
  HelpCircle,
  House,
  Landmark,
  Search,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Wallet,
  QrCode,
  Coins,
  Lightbulb,
  CreditCard,
  ReceiptText,
} from "lucide-react";
import { cloneElement, createContext, isValidElement, useContext, useEffect, useMemo, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { getBankByName } from "@/lib/banks";
import { FONTS, type AppSettings, type PhonePeAction, type PhonePeConfig } from "@/lib/app-settings";
import { formatINR, setDraft, buildDraftFrom, type Transaction } from "@/lib/upi-store";
import { statusMeta } from "@/lib/screen-config";
import { groupTransactionsByMonth, maskPhonePeAccount } from "@/lib/pure-phone-history";
import { maskUpiId, paymentMethodLabel } from "@/lib/upi-recipient";
import { shareReceipt } from "@/lib/receipt-image";
import { PHONE_PE_EDITOR_LAYERS, resolvePhonePeEditorElement, type PhonePeEditorConfig, type PhonePeEditorScreen, type PhonePeEditorViewport } from "@/lib/phone-pe-visual-editor";
import { getPhonePeFailureTitle } from "@/lib/phone-pe-failure";
import { TrxnIntFailure } from "@/components/upi/TrxnIntFailure";
import upiPoweredStrip from "@/assets/upi-powered-strip.png.asset.json";
import { AppBrandingLockup } from "@/components/upi/AppBranding";

type EditorContextValue = {
  config: PhonePeEditorConfig;
  screen: PhonePeEditorScreen;
  viewport: PhonePeEditorViewport;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: Record<string, unknown>) => void;
  onGuideChange: (guides: { x: boolean; y: boolean }) => void;
};

const EditorContext = createContext<EditorContextValue | null>(null);

export function PhonePeEditorProvider({ value, children }: { value: EditorContextValue; children: ReactNode }) {
  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

function PhonePeEditorLayer({ id, children, screen }: { id: string; children: ReactNode; screen?: PhonePeEditorScreen }) {
  const editor = useContext(EditorContext);
  if (!editor) return <>{children}</>;
  const targetScreen = screen ?? editor.screen;
  const rendered: ReactNode[] = [<EditorLayerItem key={id} id={id} screen={targetScreen}>{children}</EditorLayerItem>];
  const element = resolvePhonePeEditorElement(editor.config, targetScreen, id, editor.viewport);
  for (let index = 0; index < Math.min(5, element.duplicateCount ?? 0); index += 1) {
    const duplicateId = `${id}--copy-${index + 1}`;
    rendered.push(<EditorLayerItem key={duplicateId} id={duplicateId} screen={targetScreen}>{children}</EditorLayerItem>);
  }
  return <>{rendered}</>;
}

function EditorLayerItem({ id, children, screen }: { id: string; children: ReactNode; screen: PhonePeEditorScreen }) {
  const editor = useContext(EditorContext);
  if (!editor) return <>{children}</>;
  const element = resolvePhonePeEditorElement(editor.config, screen, id, editor.viewport);
  if (element.visible === false) return null;
  const style: CSSProperties = {
    position: "relative",
    display: element.width ? "block" : undefined,
    boxSizing: "border-box",
    left: element.x ? `${element.x}${element.xUnit ?? "px"}` : undefined,
    top: element.y ? `${element.y}${element.yUnit ?? "px"}` : undefined,
    transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined,
    width: element.width ? element.widthUnit === "%" ? `${element.width}%` : `${element.width}px` : undefined,
    height: element.height ? `${element.height}px` : undefined,
    margin: element.margin,
    padding: element.padding,
    textAlign: element.align === "center" ? "center" : element.align === "end" ? "right" : element.align === "start" ? "left" : undefined,
    zIndex: element.zIndex,
    fontSize: element.fontSize ? `${element.fontSize}px` : undefined,
    fontWeight: element.fontWeight,
    fontFamily: element.fontFamily ? FONTS[element.fontFamily]?.family : undefined,
    color: element.color,
    backgroundColor: element.backgroundColor,
    borderRadius: element.borderRadius ? `${element.borderRadius}px` : undefined,
    border: element.borderColor ? `1px solid ${element.borderColor}` : undefined,
    boxShadow: element.shadow && element.shadow !== "none" ? `var(--shadow-card)` : undefined,
    outline: editor.selectedId === id ? "2px solid var(--primary)" : undefined,
    outlineOffset: editor.selectedId === id ? "2px" : undefined,
    touchAction: "none",
    cursor: element.locked ? "not-allowed" : "grab",
    opacity: element.locked ? 0.72 : undefined,
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (element.locked) return;
    event.preventDefault();
    event.stopPropagation();
    editor.onSelect(id);
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragX = String(event.clientX);
    event.currentTarget.dataset.dragY = String(event.clientY);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || element.locked) return;
    const lastX = Number(event.currentTarget.dataset.dragX || event.clientX);
    const lastY = Number(event.currentTarget.dataset.dragY || event.clientY);
    const parentRect = event.currentTarget.parentElement?.getBoundingClientRect();
    const nextX = (element.x ?? 0) + (element.xUnit === "%" && parentRect ? ((event.clientX - lastX) / parentRect.width) * 100 : event.clientX - lastX);
    const nextY = (element.y ?? 0) + (element.yUnit === "%" && parentRect ? ((event.clientY - lastY) / parentRect.height) * 100 : event.clientY - lastY);
    event.currentTarget.dataset.dragX = String(event.clientX);
    event.currentTarget.dataset.dragY = String(event.clientY);
    const rect = event.currentTarget.getBoundingClientRect();
    const snapX = Math.abs(nextX) < 6 || Math.abs(rect.left + rect.width / 2 - window.innerWidth / 2) < 7;
    const snapY = Math.abs(nextY) < 6;
    editor.onGuideChange({ x: snapX, y: snapY });
    editor.onChange(id, { x: snapX ? 0 : nextX, y: snapY ? 0 : nextY });
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    editor.onGuideChange({ x: false, y: false });
  };
  const onResizeStart = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (element.locked) return;
    event.preventDefault();
    event.stopPropagation();
    editor.onSelect(id);
    const wrapper = event.currentTarget.parentElement;
    const container = wrapper?.parentElement?.getBoundingClientRect();
    const bounds = wrapper?.getBoundingClientRect();
    event.currentTarget.dataset.startX = String(event.clientX);
    event.currentTarget.dataset.startY = String(event.clientY);
    event.currentTarget.dataset.startWidth = String(bounds?.width ?? 160);
    event.currentTarget.dataset.startHeight = String(bounds?.height ?? 48);
    event.currentTarget.dataset.containerWidth = String(container?.width ?? 0);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onResizeMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const startX = Number(event.currentTarget.dataset.startX);
    const startY = Number(event.currentTarget.dataset.startY);
    const startWidth = Number(event.currentTarget.dataset.startWidth);
    const startHeight = Number(event.currentTarget.dataset.startHeight);
    const containerWidth = Number(event.currentTarget.dataset.containerWidth);
    if (![startX, startY, startWidth, startHeight].every(Number.isFinite)) return;
    const widthPx = Math.max(32, startWidth + event.clientX - startX);
    const height = Math.max(32, startHeight + event.clientY - startY);
    const percentageWidth = element.widthUnit === "%" && containerWidth > 0;
    editor.onChange(id, {
      width: percentageWidth ? (widthPx / containerWidth) * 100 : widthPx,
      widthUnit: percentageWidth ? "%" : "px",
      height,
    });
  };
  const onResizeEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return <div data-phone-pe-editor-id={id} data-editor-selected={editor.selectedId === id || undefined} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} style={style}>
    {element.content !== undefined && isValidElement(children) ? cloneElement(children, {}, element.content) : children}
    {editor.selectedId === id && !element.locked && <button type="button" aria-label={`Resize ${PHONE_PE_EDITOR_LAYERS[screen].find((layer) => layer.id === id)?.label ?? "selected layer"}`} onPointerDown={onResizeStart} onPointerMove={onResizeMove} onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd} className="absolute -bottom-2 -right-2 z-30 grid h-5 w-5 touch-none place-items-center rounded-sm border border-primary bg-background text-primary shadow-sm" style={{ cursor: "nwse-resize" }}><span aria-hidden="true" className="h-2 w-2 border-b-2 border-r-2 border-current" /></button>}
  </div>;
}

type AppRoute = "/" | "/pay-anyone" | "/to-bank" | "/manage-accounts" | "/balance" | "/recharge" | "/explore" | "/alerts" | "/scan" | "/history";
const ROUTES = new Set<AppRoute>(["/", "/pay-anyone", "/to-bank", "/manage-accounts", "/balance", "/recharge", "/explore", "/alerts", "/scan", "/history"]);
const iconComponents = { Smartphone, Landmark, Wallet, Eye, House, Search, QrCode, Bell, Clock3, Coins, Lightbulb, CreditCard, ReceiptText, HelpCircle };

function safeRoute(value: string): AppRoute {
  return ROUTES.has(value as AppRoute) ? value as AppRoute : "/";
}

function phonePeStyle(config: PhonePeConfig): CSSProperties {
  const { colors, layout, typography } = config;
  return {
    "--pe-primary": colors.primary,
    "--pe-secondary": colors.secondary,
    "--pe-background": colors.background,
    "--pe-card": colors.card,
    "--pe-text": colors.text,
    "--pe-success": colors.success,
    "--pe-error": colors.error,
    "--pe-radius": `${layout.cardRadius}px`,
    "--pe-button-radius": `${layout.buttonRadius}px`,
    "--pe-gap": `${layout.sectionSpacing}px`,
    "--pe-font-size": `${typography.fontSize}px`,
    "--pe-icon-size": `${typography.iconSize}px`,
    "--pe-motion": layout.animationSpeed === "none" ? "0ms" : layout.animationSpeed === "fast" ? "120ms" : layout.animationSpeed === "slow" ? "360ms" : "220ms",
    "--primary": "var(--app-brand-color, " + colors.primary + ")",
    "--primary-foreground": "#ffffff",
    "--background": colors.background,
    "--foreground": colors.text,
    "--card": colors.card,
    "--card-foreground": colors.text,
    "--secondary": colors.background,
    "--muted": colors.background,
    "--muted-foreground": colors.text,
    "--border": "color-mix(in srgb, var(--pe-text) 14%, var(--pe-background))",
    "--input": "color-mix(in srgb, var(--pe-text) 20%, var(--pe-background))",
    "--success": colors.success,
    "--destructive": colors.error,
    "--radius": `${layout.cardRadius}px`,
    backgroundColor: colors.background,
    color: colors.text,
    fontFamily: FONTS[typography.fontKey]?.family ?? FONTS.roboto.family,
    fontSize: `${typography.fontSize}px`,
  } as CSSProperties;
}

function Frame({ settings, children, previewMode = false, onClickCapture }: { settings: AppSettings; children: React.ReactNode; previewMode?: boolean; onClickCapture?: React.MouseEventHandler<HTMLDivElement> }) {
  const config = settings.phonePeConfig;
  const editor = useContext(EditorContext);
  const viewportWidth: Record<PhonePeEditorViewport, number> = { smallMobile: 320, standardMobile: 390, largeMobile: 430, tablet: 768, desktop: 1024 };
  const stopPreviewLinks: React.MouseEventHandler<HTMLDivElement> | undefined = previewMode ? (event) => { if ((event.target as HTMLElement).closest("a")) event.preventDefault(); onClickCapture?.(event); } : onClickCapture;
  return <div className={`app-screen ${previewMode ? "app-screen-preview" : ""} phone-pe-page mx-auto min-h-screen w-full ${editor ? "" : "max-w-md"} ${previewMode ? "" : "pb-24"}`} onClickCapture={stopPreviewLinks} style={{ ...phonePeStyle(config), maxWidth: editor ? `${viewportWidth[editor.viewport]}px` : undefined }}>{children}</div>;
}

export function PhonePeHome({ settings, previewMode = false }: { settings: AppSettings; previewMode?: boolean }) {
  const config = settings.phonePeConfig;
  const promos = config.promos.filter((promo) => promo.enabled && promo.mediaUrl);
  const configuredPromos = config.promos.filter((promo) => promo.enabled);
  const promoItems = configuredPromos.length ? configuredPromos : [{ id: "cashback-default", title: "Cashback", subtitle: "", mediaUrl: "", mediaType: "image" as const, enabled: true }];
  const [promoIndex, setPromoIndex] = useState(0);
  useEffect(() => {
    if (config.layout.randomPromo && promoItems.length > 1) setPromoIndex(Math.floor(Math.random() * promoItems.length));
  }, [config.layout.randomPromo, promoItems.length]);
  const safePromoIndex = promoItems.length ? promoIndex % promoItems.length : 0;
  const shownPromo = promoItems[safePromoIndex] ?? null;
  const billActions = [
    { label: "Mobile Recharge", icon: Smartphone, route: "/recharge" as const },
    { label: "Rent via Credit Card", icon: House, route: "/recharge" as const },
    { label: "Electricity Bill", icon: Lightbulb, route: "/recharge" as const },
    { label: "Loan Repayment", icon: ReceiptText, route: "/recharge" as const },
  ];
  const loanActions = [
    { label: "Personal Loan", icon: Coins },
    { label: "Mutual Funds Loan", icon: Landmark },
    { label: "Gold Loan", icon: Coins },
    { label: "Credit Score", icon: CreditCard },
  ];
  const sections = config.sections;
  return <Frame settings={settings} previewMode={previewMode}>
      {sections.home && <>
      <PhonePeEditorLayer id="home.hero"><section className="phone-pe-hero relative flex flex-col justify-between overflow-hidden px-5 pb-5 pt-0 text-primary-foreground" style={{ minHeight: `${config.layout.heroHeight}px`, backgroundColor: settings.branding.headerBackground || config.colors.primary }}>
        {config.layout.heroImageUrl && <><img src={config.layout.heroImageUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" /><span aria-hidden="true" className="absolute inset-0" style={{ backgroundColor: config.colors.primary, opacity: 0.76 }} /></>}
        <div className="relative z-10 flex items-center justify-between" style={{ minHeight: `${config.layout.headerHeight}px` }}>
          <PhonePeEditorLayer id="home.brand"><Link to="/" className="min-w-0 flex-1 font-semibold" aria-label={`${settings.appName} demo home`}><AppBrandingLockup settings={settings} background={false} foregroundColor="var(--primary-foreground)" /></Link></PhonePeEditorLayer>
          <div className="flex shrink-0 items-center gap-1">
            <PhonePeEditorLayer id="home.search"><Link to="/pay-anyone" aria-label="Search people to pay" title="Search" className="grid h-9 w-9 place-items-center rounded-full hover:bg-primary-foreground/10"><Search className="h-5 w-5" /></Link></PhonePeEditorLayer>
            <PhonePeEditorLayer id="home.notifications"><Link to="/alerts" aria-label="Notifications" title="Notifications" className="grid h-9 w-9 place-items-center rounded-full hover:bg-primary-foreground/10"><Bell className="h-5 w-5" /></Link></PhonePeEditorLayer>
          </div>
        </div>
        <div className="relative z-10 pb-4 text-center">
          <PhonePeEditorLayer id="home.eyebrow"><p className="text-sm opacity-85">{config.copy.heroEyebrow}</p></PhonePeEditorLayer>
          <PhonePeEditorLayer id="home.title"><h1 className="mt-1 text-2xl font-bold leading-tight">{config.copy.heroTitle}</h1></PhonePeEditorLayer>
          <PhonePeEditorLayer id="home.subtitle"><p className="mt-2 text-sm opacity-80">{config.copy.heroSubtitle}</p></PhonePeEditorLayer>
          <PhonePeEditorLayer id="home.heroButton"><Link to="/balance" className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary-foreground px-4 py-2 text-sm font-semibold text-primary" style={{ borderRadius: `${config.layout.buttonRadius}px` }}>{config.copy.heroButton}<ArrowRight className="h-4 w-4" /></Link></PhonePeEditorLayer>
        </div>
        <PhonePeEditorLayer id="home.balanceLabel"><span className="relative z-10 mx-auto rounded-full border border-primary-foreground/25 bg-primary-foreground/10 px-4 py-2 text-[11px] font-bold">DEMO BALANCE · NO BANK CONNECTION</span></PhonePeEditorLayer>
      </section></PhonePeEditorLayer>

      {config.homeContent.transfers && <PhonePeEditorLayer id="home.transfers"><PhoneSection settings={settings} title={config.copy.transfersTitle} actionLabel="Refer → ₹1200" actionTo="/explore">
        <PhonePeEditorLayer id="home.transferActions"><div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${config.layout.homeColumns}, minmax(0, 1fr))` }}>
          {config.actions.filter((action) => action.enabled).map((action) => <TransferAction key={action.id} action={action} />)}
        </div></PhonePeEditorLayer>
      </PhoneSection></PhonePeEditorLayer>}

      {config.homeContent.offers && shownPromo && <PhonePeEditorLayer id="home.offers"><PhoneSection settings={settings} title={config.copy.offersTitle} compact>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <PhonePeEditorLayer id="home.promo"><div className="flex min-w-64 shrink-0 items-center gap-3 overflow-hidden rounded-md border border-border bg-card p-2">
            {shownPromo.mediaUrl && shownPromo.mediaType === "video" ? <video src={shownPromo.mediaUrl} className="h-14 w-16 shrink-0 rounded object-cover" muted playsInline controls /> : shownPromo.mediaUrl ? <img src={shownPromo.mediaUrl} alt={shownPromo.title || "Configured promotion"} className="h-14 w-16 shrink-0 rounded object-cover" /> : <span className="grid h-14 w-16 shrink-0 place-items-center rounded bg-primary/10 text-primary"><Coins className="h-6 w-6" /></span>}
            <span className="min-w-0"><span className="block truncate text-xs font-semibold">{shownPromo.title}</span><span className="block truncate text-[10px] text-muted-foreground">{shownPromo.subtitle}</span></span>
            {!config.layout.randomPromo && promoItems.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label="Next promotion" onClick={() => setPromoIndex((index) => (index + 1) % promoItems.length)}><ChevronRight className="h-4 w-4" /></Button>}
          </div></PhonePeEditorLayer>
        </div>
      </PhoneSection></PhonePeEditorLayer>}

      {config.homeContent.bills && <PhonePeEditorLayer id="home.bills"><PhoneSection settings={settings} title={config.copy.billsTitle} actionLabel="More" actionTo="/recharge">
        <div className="grid grid-cols-4 gap-2">{billActions.map(({ label, icon: Icon, route }) => <Link key={label} to={route} className="flex min-w-0 flex-col items-center gap-2 text-center"><span className="grid h-12 w-full place-items-center rounded-md border border-border bg-muted/50 text-primary"><Icon style={{ height: "var(--pe-icon-size)", width: "var(--pe-icon-size)" }} /></span><span className="text-[11px] font-medium leading-tight">{label}</span></Link>)}</div>
        <Link to="/recharge" className="mt-3 flex items-center justify-between gap-3 rounded-md border border-border bg-muted/50 px-3 py-2.5 text-sm"><span className="min-w-0 truncate">Browse demo bill payments</span><ChevronRight className="h-4 w-4 shrink-0" /></Link>
      </PhoneSection></PhonePeEditorLayer>}

      {config.homeContent.loans && <PhonePeEditorLayer id="home.loans"><PhoneSection settings={settings} title={config.copy.loansTitle} actionLabel="More" actionTo="/explore">
        <div className="grid grid-cols-4 gap-2">{loanActions.map(({ label, icon: Icon }) => <Link key={label} to="/explore" className="flex min-w-0 flex-col items-center gap-2 text-center"><span className="grid h-12 w-full place-items-center rounded-md border border-border bg-muted/50 text-primary"><Icon style={{ height: "var(--pe-icon-size)", width: "var(--pe-icon-size)" }} /></span><span className="text-[11px] font-medium leading-tight">{label}</span></Link>)}</div>
        <Link to="/explore" className="mt-3 flex items-center justify-between rounded-md border border-border bg-muted/50 px-3 py-2.5 text-sm"><span>Explore simulated financial tools</span><ChevronRight className="h-4 w-4" /></Link>
      </PhoneSection></PhonePeEditorLayer>}

      {config.homeContent.metals && <PhonePeEditorLayer id="home.metals"><PhoneSection settings={settings} title={config.copy.metalsTitle} actionLabel="Explore" actionTo="/explore"><div className="no-scrollbar flex gap-2 overflow-x-auto">{["Gold", "Silver", "Platinum"].map((metal) => <Link key={metal} to="/explore" className="flex min-h-20 min-w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-md border border-border bg-card px-3 py-3 text-center"><Coins className="h-6 w-6 text-primary" /><span className="text-xs font-semibold">{metal}</span></Link>)}</div></PhoneSection></PhonePeEditorLayer>}
      <PhonePeEditorLayer id="home.disclosure"><p className="px-5 py-5 text-center text-[11px] text-muted-foreground">Demo interface · no actual bank or UPI transfers</p></PhonePeEditorLayer>
    </>}
    {previewMode && config.sections.navigation && <PhonePeBottomNav settings={settings} previewMode />}
  </Frame>;
}

function TransferAction({ action }: { action: PhonePeAction }) {
  const Icon = iconComponents[action.icon as keyof typeof iconComponents] ?? Wallet;
  return <Link to={safeRoute(action.to)} className="flex min-w-0 flex-col items-center gap-2 rounded-md px-1 py-2 text-center hover:bg-muted"><span className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground"><Icon style={{ height: "var(--pe-icon-size)", width: "var(--pe-icon-size)" }} /></span><span className="text-[11px] font-medium leading-tight">{action.label}</span></Link>;
}

function PhoneSection({ settings, title, actionLabel, actionTo, compact = false, children }: { settings: AppSettings; title: string; actionLabel?: string; actionTo?: AppRoute; compact?: boolean; children: React.ReactNode }) {
  return <section className={`${compact ? "py-3" : "py-5"} border-b border-border px-5`} style={{ paddingBlock: compact ? "12px" : `${settings.phonePeConfig.layout.sectionSpacing}px` }}>
    <div className="mb-3 flex min-w-0 items-center justify-between gap-3"><h2 className="min-w-0 truncate text-base font-bold">{title}</h2>{actionLabel && actionTo && <Link to={actionTo} className="shrink-0 text-xs font-semibold text-primary">{actionLabel}</Link>}</div>{children}
  </section>;
}

const DEFAULT_NAV = [
  { id: "home", label: "Home", icon: House, to: "/" as const },
  { id: "search", label: "Search", icon: Search, to: "/pay-anyone" as const },
  { id: "scan", label: "QR / Scan", icon: QrCode, to: "/scan" as const },
  { id: "alerts", label: "Alerts", icon: Bell, to: "/alerts" as const },
  { id: "history", label: "History", icon: Clock3, to: "/history" as const },
];

export function PhonePeBottomNav({ settings, previewMode = false }: { settings: AppSettings; previewMode?: boolean }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const config = settings.phonePeConfig;
  if (!config.sections.navigation || (!previewMode && (pathname.startsWith("/admin") || pathname.startsWith("/pay/")))) return null;
  const tabs = config.navigation.length === 5 ? config.navigation : DEFAULT_NAV;
  return <nav aria-label="Main navigation" className={`${previewMode ? "sticky" : "fixed"} phone-pe-nav inset-x-0 bottom-0 z-40 mx-auto grid w-full max-w-md grid-cols-5 items-end border-t border-border bg-background/95 px-1 pt-2 backdrop-blur`} style={{ minHeight: `${config.layout.navHeight}px`, paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))", backgroundColor: config.colors.background }}>
    {tabs.map((tab, index) => {
      const defaultTab = DEFAULT_NAV.find((item) => item.id === tab.id) ?? DEFAULT_NAV[index] ?? DEFAULT_NAV[0];
      const Icon = iconComponents[tab.icon as keyof typeof iconComponents] ?? defaultTab.icon;
      const to = safeRoute(tab.to);
      const active = to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
      const scan = tab.id === "scan";
      return <PhonePeEditorLayer key={tab.id} id={`navigation.${tab.id}`} screen="navigation"><Link to={to} aria-current={active ? "page" : undefined} aria-label={tab.label} className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-center ${active ? "text-primary" : "text-muted-foreground"}`}>
        <span className={scan ? "-mt-5 grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground" : "grid h-6 w-8 place-items-center"}><Icon className={scan ? "h-6 w-6" : "h-5 w-5"} /></span><span className="max-w-full truncate text-[10px] font-medium">{tab.label}</span>
      </Link></PhonePeEditorLayer>;
    })}
  </nav>;
}

export function PhonePeHistory({ settings, txns, previewMode = false }: { settings: AppSettings; txns: Transaction[]; previewMode?: boolean }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtered = useMemo(() => txns.filter((txn) => {
    const search = [txn.beneficiaryName, txn.bankName, txn.upiId, txn.accountNumber, txn.note, txn.utr, txn.txnId, txn.fromBankName, txn.fromAccountMasked].filter(Boolean).join(" ").toLowerCase();
    if (query && !search.includes(query.toLowerCase())) return false;
    if (active === "Sent" && txn.type !== "sent") return false;
    if (active === "Received" && txn.type !== "received") return false;
    if (["Success", "Pending", "Processing", "Failed"].includes(active ?? "") && txn.status !== active?.toLowerCase()) return false;
    return true;
  }), [txns, query, active]);
  const groups = groupTransactionsByMonth(filtered);
  const exportRows = () => {
    const rows = [["Date", "Recipient", "Type", "Status", "Amount", "Transaction ID", "Reference"], ...filtered.map((txn) => [new Date(txn.createdAt).toISOString(), txn.beneficiaryName, txn.type, txn.status, txn.amount.toFixed(2), txn.txnId, txn.utr])];
    const csv = rows.map((row) => row.map((item) => `"${String(item).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "simulated-transactions.csv"; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const filters = ["Sent", "Received", "Success", "Pending", "Processing", "Failed"];
  const config = settings.phonePeConfig;
  return <Frame settings={settings} previewMode={previewMode} onClickCapture={previewMode ? (event) => { if ((event.target as HTMLElement).closest("a")) event.preventDefault(); } : undefined}><main className="min-h-screen pb-24" style={{ backgroundColor: config.history.pageBackground }}>
    <PhonePeEditorLayer id="history.heading"><header className="px-5 pb-5 pt-0">
      <PhonePeEditorLayer id="history.brand"><AppBrandingLockup settings={settings} background={false} className="mb-2" /></PhonePeEditorLayer>
      {config.history.showHelp && <div className="flex justify-end"><PhonePeEditorLayer id="history.help"><Link to="/alerts" aria-label="History help" className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted"><HelpCircle className="h-6 w-6" /></Link></PhonePeEditorLayer></div>}
      <div className="mt-3 flex min-w-0 items-center justify-between gap-3"><h1 className="min-w-0 truncate text-3xl font-bold">{config.copy.historyTitle}</h1>{config.history.showStatements && <PhonePeEditorLayer id="history.statement"><Button variant="outline" size="sm" onClick={exportRows} className="h-11 shrink-0 rounded-full px-4 text-sm font-semibold"><Download className="h-4 w-4" />My Statements</Button></PhonePeEditorLayer>}</div>
      {config.history.showSearch && <PhonePeEditorLayer id="history.search"><div className="mt-6 flex min-w-0 items-center gap-2 rounded-full px-4" style={{ backgroundColor: config.history.searchBackground }}><Search className="h-6 w-6 shrink-0" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" aria-label="Search transactions" className="h-16 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground" />{config.history.showFilters && <><span className="h-8 w-px shrink-0 bg-border" /><Button variant="ghost" size="icon" aria-label="Filter transactions" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)} className="h-11 w-11"><SlidersHorizontal className="h-6 w-6" /></Button></>}</div></PhonePeEditorLayer>}
      {filtersOpen && config.history.showFilters && <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">{filters.map((filter) => <Button key={filter} variant={active === filter ? "default" : "outline"} size="sm" onClick={() => setActive(active === filter ? null : filter)} className="shrink-0">{filter}</Button>)}</div>}
    </header></PhonePeEditorLayer>
    {txns.length > 0 && config.history.showSimulationNotice && <PhonePeEditorLayer id="history.notice"><div className="border-y border-border bg-muted/30 px-5 py-2 text-[10px] font-semibold text-muted-foreground">SIMULATED TRANSACTIONS · NOT BANK CONFIRMED</div></PhonePeEditorLayer>}
        <PhonePeEditorLayer id="history.transactions">{groups.length ? groups.map((group) => <section key={group.key}><div className="flex items-center justify-between gap-3 border-y border-border bg-muted/20 px-5 py-4"><h2 className="truncate text-base font-medium text-muted-foreground">{group.label}</h2>{config.history.showMonthlyTotals && <span className="shrink-0 text-right text-lg font-medium tabular-nums">{formatINR(group.total)}</span>}</div><ul className="divide-y divide-border">{group.transactions.map((txn) => <li key={txn.id}><PhonePeHistoryRow txn={txn} config={config} /></li>)}</ul></section>) : <p className="px-5 py-16 text-center text-sm text-muted-foreground">{query || active ? "No transactions match your search." : "No saved transactions yet."}</p>}</PhonePeEditorLayer>
  </main>{previewMode && settings.phonePeConfig.sections.navigation && <PhonePeBottomNav settings={settings} previewMode />}</Frame>;
}

function PhonePeHistoryRow({ txn, config }: { txn: Transaction; config: PhonePeConfig }) {
  const fallback = getBankByName(txn.bankName);
  const receiverById = useBankRecord(txn.bankId);
  const receiverByName = useBankRecord(fallback?.id);
  const receiverBank = receiverById ?? receiverByName ?? fallback;
  const senderFallback = getBankByName(txn.fromBankName);
  const senderById = useBankRecord(txn.fromBankId);
  const senderByName = useBankRecord(senderFallback?.id);
  const senderBank = senderById ?? senderByName ?? senderFallback;
  const date = new Date(txn.createdAt);
  const meta = statusMeta(txn.status);
  const StatusIcon = txn.status === "success" ? Check : txn.status === "failed" ? CircleAlert : Clock3;
  return <Link to="/history/$txnId" params={{ txnId: txn.id }} aria-label={`${txn.beneficiaryName}, ${formatINR(txn.amount)}, ${meta.label}`} className={`grid ${config.receipt.showLogo ? "grid-cols-[2.5rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"} items-center gap-3 px-5 hover:bg-muted/30`} style={{ paddingBlock: config.history.rowPadding }}>
    {config.receipt.showLogo && <BankLogo bank={receiverBank} size="md" />}
    <span className="min-w-0"><span className="block text-sm text-muted-foreground">{txn.type === "received" ? "Payment from" : "Paid to"}</span><span className="block truncate text-lg font-medium">{txn.beneficiaryName}</span>{config.history.showRecipientAccount && (txn.accountNumber || txn.upiId) && <span className="block truncate text-sm text-muted-foreground">{txn.accountNumber ? maskPhonePeAccount(txn.accountNumber) : maskUpiId(txn.upiId)}</span>}{config.history.showRecipientBank && (receiverBank?.name || txn.bankName) && <span className="block truncate text-sm text-muted-foreground">{receiverBank?.name ?? txn.bankName}</span>}<span className="mt-1 block text-sm text-muted-foreground">{date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true })}</span>{config.history.showSource && txn.type === "sent" && <span className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground"><span className="shrink-0">Debited from</span><BankLogo bank={senderBank} size="sm" /><span className="truncate">{senderBank?.name ?? txn.fromBankName ?? "Bank unavailable"} · {maskPhonePeAccount(txn.fromAccountMasked) || "account unavailable"}</span></span>}</span>
    <span className="min-w-[5.5rem] shrink-0 text-right"><span className="block text-lg font-bold tabular-nums">{txn.type === "received" ? "+" : "−"}{formatINR(txn.amount)}</span>{config.history.showStatus && <span className={`mt-1 inline-flex items-center justify-end gap-1 text-sm font-medium ${meta.tone}`}><StatusIcon className="h-4 w-4" />{meta.label}</span>}</span>
  </Link>;
}

export function PhonePeTransactionView({ txn, settings, mode, extraSlot, previewMode = false }: { txn: Transaction; settings: AppSettings; mode: "details" | "success"; extraSlot?: React.ReactNode; previewMode?: boolean }) {
  const config = settings.phonePeConfig;
  const nav = useNavigate();
  const [transferOpen, setTransferOpen] = useState(true);
  const editorScreen: PhonePeEditorScreen = mode === "success" ? "success" : "details";
  const receiverFallback = getBankByName(txn.bankName);
  const receiverById = useBankRecord(txn.bankId);
  const receiverByName = useBankRecord(receiverFallback?.id);
  const receiverBank = receiverById ?? receiverByName ?? receiverFallback;
  const senderFallback = getBankByName(txn.fromBankName);
  const senderById = useBankRecord(txn.fromBankId);
  const senderByName = useBankRecord(senderFallback?.id);
  const senderBank = senderById ?? senderByName ?? senderFallback;
  const successful = txn.status === "success";
  const status = statusMeta(txn.status);
  const date = new Date(txn.createdAt);
  const time = `${date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })} on ${date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`;
  const maskedRecipient = txn.accountNumber ? maskPhonePeAccount(txn.accountNumber) : txn.upiId ?? "";
  const maskedSource = maskPhonePeAccount(txn.fromAccountMasked);
  const payAgain = () => { if (previewMode) return; setDraft(buildDraftFrom({ recipientName: txn.beneficiaryName, accountNumber: txn.accountNumber, upiId: txn.upiId, bankId: txn.bankId, bankName: txn.bankName })); nav({ to: "/pay/amount" }); };
  const copy = async (label: string, value: string) => { if (previewMode) return; try { await navigator.clipboard.writeText(value); toast.success(`${label} copied`); } catch { toast.error(`Could not copy ${label}`); } };
  const share = () => { if (!previewMode) void shareReceipt(txn, { demo: true }); };
  const statusIcon = successful ? Check : txn.status === "failed" ? CircleAlert : Clock3;
  const StatusIcon = statusIcon;
  return <Frame settings={settings} previewMode={previewMode}>
    {mode === "success" && config.sections.success && <PhonePeEditorLayer id="success.brand" screen="success"><AppBrandingLockup settings={settings} background={false} /></PhonePeEditorLayer>}
    {mode === "success" && config.sections.success && <PhonePeEditorLayer id="success.banner" screen="success"><div className="px-5 py-4 text-primary-foreground" style={{ backgroundColor: settings.branding.headerBackground || (successful ? config.receipt.headerColor : txn.status === "failed" ? config.colors.error : config.colors.primary) }}>{config.receipt.showSuccessIcon && <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-foreground" style={{ color: successful ? config.receipt.successIconColor : config.colors.error }}><StatusIcon className="h-8 w-8" /></div>}<h1 className="mt-3 text-center text-xl font-bold">{successful ? "Payment Successful" : status.label}</h1><p className="mt-1 text-center text-sm">{time}</p></div></PhonePeEditorLayer>}
    {(mode === "details" || !config.sections.success) && <PhonePeEditorLayer id="details.header" screen="details"><header className="flex min-h-24 flex-col gap-1 px-4 py-3 text-primary-foreground" style={{ backgroundColor: settings.branding.headerBackground || (successful ? config.receipt.headerColor : txn.status === "failed" ? config.colors.error : config.colors.primary) }}><div className="flex min-w-0 items-center gap-3"><Link to="/history" aria-label="Back to history" className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-primary-foreground/10"><ArrowLeft className="h-6 w-6" /></Link><AppBrandingLockup settings={settings} background={false} foregroundColor="var(--primary-foreground)" className="min-w-0 flex-1" /></div><div className="pl-[3.25rem]"><h1 className="text-xl font-bold">{successful ? "Transaction Successful" : status.label}</h1><p className="mt-1 text-sm opacity-90">{time}</p><p className="mt-1 text-[10px] font-semibold">SIMULATED · NOT BANK CONFIRMED</p></div></header></PhonePeEditorLayer>}
    <main className="min-h-screen space-y-3 px-2 pb-8 pt-3" style={{ backgroundColor: config.receipt.pageBackground }}>
      <section className="rounded-[var(--pe-radius)] border border-border bg-card p-5" style={{ backgroundColor: config.receipt.backgroundColor, fontSize: `${config.typography.fontSize * config.receipt.fontSizeScale}px` }}>
        <PhonePeEditorLayer id={mode === "success" ? "success.recipient" : "details.recipient"} screen={editorScreen}>{config.receipt.showRecipient && <><h2 className="text-xl font-bold">{txn.type === "received" ? "Received from" : "Paid to"}</h2><div className={`mt-6 grid ${config.receipt.showLogo ? "grid-cols-[3rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"} items-start gap-4`}>{config.receipt.showLogo && <BankLogo bank={receiverBank} size="md" />}<div className="min-w-0"><p className="break-words text-lg font-medium">{txn.beneficiaryName}</p>{maskedRecipient && <p className="mt-1 break-all text-base text-muted-foreground">{txn.upiId ? `UPI ID: ${txn.upiId}` : maskedRecipient}</p>}<p className="mt-1 break-words text-base text-muted-foreground">{receiverBank?.name ?? txn.bankName ?? "Bank details unavailable"}</p></div><p className="shrink-0 text-right text-xl font-bold tabular-nums">{formatINR(txn.amount)}</p></div></>}</PhonePeEditorLayer>
        <PhonePeEditorLayer id={mode === "success" ? "success.account" : "details.account"} screen={editorScreen}>{config.receipt.showBankingInfo && txn.accountNumber && <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.5fr)] gap-3 border-y border-border py-4 text-base"><span className="text-muted-foreground">{config.receipt.labels.bankingName}</span><span className="text-muted-foreground">:</span><span className="min-w-0"><span className="block break-words">{txn.beneficiaryName}</span><span className="mt-1 block break-all text-muted-foreground">{config.receipt.labels.bankAccount} {maskPhonePeAccount(txn.accountNumber)}</span><span className="mt-1 block text-xs font-medium text-muted-foreground">{config.receipt.labels.verification}</span></span></div>}</PhonePeEditorLayer>
        <PhonePeEditorLayer id={mode === "success" ? "success.transfer" : "details.transfer"} screen={editorScreen}>{config.sections.details && (config.receipt.showTransaction || config.receipt.showSource || config.receipt.showDateTime || config.receipt.showPaymentMethod || config.receipt.showStatus) && <><Button type="button" variant="ghost" onClick={() => setTransferOpen((open) => !open)} aria-expanded={transferOpen} className="mt-2 h-auto w-full justify-between px-0 py-5 text-left text-base font-medium"><span className="inline-flex items-center gap-3"><ReceiptText className="h-6 w-6" />{config.receipt.labels.transferDetails}</span><ChevronDown className={`h-5 w-5 transition-transform ${transferOpen ? "rotate-180" : ""}`} /></Button>{transferOpen && <div className="space-y-5 border-t border-border pt-4">{config.receipt.showTransaction && txn.txnId && <CopyRow label={config.receipt.labels.transactionId} value={txn.txnId} onCopy={() => void copy("Transaction ID", txn.txnId)} />}{config.receipt.showSource && <div><p className="text-sm text-muted-foreground">{txn.type === "received" ? "Received through" : config.receipt.labels.debitedFrom}</p><div className={`mt-3 grid ${config.receipt.showLogo ? "grid-cols-[3rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"} items-center gap-3`}>{config.receipt.showLogo && <BankLogo bank={senderBank} size="md" />}<div className="min-w-0"><p className="text-base font-semibold">{senderBank?.name ?? txn.fromBankName ?? "Source bank unavailable"}</p><p className="break-all text-sm text-muted-foreground">{maskedSource || "Account number unavailable"}</p></div><p className="shrink-0 text-base font-semibold tabular-nums">{formatINR(txn.amount)}</p></div></div>}{config.receipt.showTransaction && txn.utr && <CopyRow label={config.receipt.labels.reference} value={txn.utr} onCopy={() => void copy("Reference number", txn.utr)} />}{config.receipt.showDateTime && <DetailRow label={config.receipt.labels.dateTime} value={time} />}{config.receipt.showPaymentMethod && <DetailRow label={config.receipt.labels.paymentMethod} value={`${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · simulated`} />}{config.receipt.showStatus && <DetailRow label={config.receipt.labels.status} value={`${status.label} · simulated`} />}</div>}</>}</PhonePeEditorLayer>
        <PhonePeEditorLayer id={mode === "success" ? "success.actions" : "details.actions"} screen={editorScreen}><div className="mt-5 grid grid-cols-4 gap-2 border-t border-border pt-5">{config.receipt.actionsVisible.sendAgain && <ActionButton label={config.receipt.labels.sendAgain} icon={<ArrowRight />} onClick={payAgain} />}{config.receipt.actionsVisible.viewHistory && <ActionButton label={config.receipt.labels.viewHistory} icon={<Clock3 />} to="/history" />}{config.receipt.actionsVisible.splitExpense && <ActionButton label={config.receipt.labels.splitExpense} icon={<Wallet />} onClick={() => { if (!previewMode) toast.info("Split Expense is a demo-only preview."); }} />}{config.receipt.actionsVisible.shareReceipt && <ActionButton label={config.receipt.labels.shareReceipt} icon={<Share2 />} onClick={share} />}</div></PhonePeEditorLayer>
      </section>
      {extraSlot && <section className="rounded-[var(--pe-radius)] border border-border bg-card p-4">{extraSlot}</section>}
      {mode === "success" && config.sections.success && config.receipt.showPromo && config.sections.receipt && <PromoStrip config={config} />}
      {config.receipt.showSupport && <PhonePeEditorLayer id={`${editorScreen}.support`} screen={editorScreen}><Link to="/alerts" aria-label={config.copy.supportTitle} className="flex items-center gap-4 rounded-[var(--pe-radius)] border border-border bg-card px-5 py-5 text-base"><HelpCircle className="h-7 w-7 shrink-0" /><span className="min-w-0"><span className="block font-medium">{config.copy.supportTitle}</span><span className="mt-1 block text-sm text-muted-foreground">{config.copy.supportDescription}</span></span><ChevronRight className="ml-auto h-5 w-5 shrink-0" /></Link></PhonePeEditorLayer>}
      {config.receipt.showSecurityPromo && <PhonePeEditorLayer id={`${editorScreen}.security`} screen={editorScreen}><section className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-3 rounded-[var(--pe-radius)] border border-border bg-card p-5"><div className="min-w-0"><h2 className="text-base font-bold">{config.copy.securityTitle}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{config.copy.securityDescription}</p><Link to="/alerts" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">{config.copy.securityAction}<ChevronRight className="h-4 w-4" /></Link></div><span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary"><Fingerprint className="h-10 w-10" /></span></section></PhonePeEditorLayer>}
      <PhonePeEditorLayer id={mode === "success" ? "success.disclosure" : "details.disclosure"} screen={editorScreen}><p className="mx-auto max-w-sm px-6 py-2 text-center text-xs leading-relaxed text-muted-foreground"><span className="mb-1 block font-medium">{settings.appName || "Application"}</span><span className="block">{config.receipt.labels.poweredBy}&nbsp;</span><img src={upiPoweredStrip.url} alt="UPI · YES BANK" className="mx-auto mt-1 h-6 w-auto max-w-36 object-contain" /><span className="mt-2 block font-bold">SIMULATED TRANSACTION · NOT BANK CONFIRMED</span>{config.receipt.footer && <span className="mt-1 block">{config.receipt.footer}</span>}</p></PhonePeEditorLayer>
      {mode === "success" && <div className="px-5 pb-5"><Button type="button" variant="outline" onClick={() => { if (!previewMode) nav({ to: "/" }); }} className="w-full">Done</Button></div>}
    </main>
  </Frame>;
}

export function PhonePeFailureResult({ txn, settings, previewMode = false }: { txn: Transaction; settings: AppSettings; previewMode?: boolean }) {
  const failure = settings.phonePeConfig.failure;
  const failureSettings: AppSettings = {
    ...settings,
    trxnInt: {
      ...settings.trxnInt,
      activeFailed: failure.active,
      failedPresets: failure.presets,
    },
  };
  return <TrxnIntFailure
    txn={txn}
    settings={failureSettings}
    presetKey={failure.active}
    displayTitle={getPhonePeFailureTitle(failure, txn.status)}
    supportTitle={settings.phonePeConfig.copy.supportTitle}
    supportDescription={settings.phonePeConfig.copy.supportDescription}
    previewMode={previewMode}
  />;
}

export function PhonePeReceiptPreview({ txn, settings, previewMode = false }: { txn: Transaction; settings: AppSettings; previewMode?: boolean }) {
  const config = settings.phonePeConfig;
  const receiverFallback = getBankByName(txn.bankName);
  const receiverById = useBankRecord(txn.bankId);
  const receiverByName = useBankRecord(receiverFallback?.id);
  const receiverBank = receiverById ?? receiverByName ?? receiverFallback;
  const senderFallback = getBankByName(txn.fromBankName);
  const senderById = useBankRecord(txn.fromBankId);
  const senderByName = useBankRecord(senderFallback?.id);
  const senderBank = senderById ?? senderByName ?? senderFallback;
  const date = new Date(txn.createdAt);
  return <Frame settings={settings} previewMode={previewMode}><div className="min-h-screen p-3" style={{ backgroundColor: config.receipt.headerColor }}>
    <article className="mx-auto flex w-full max-w-[340px] flex-col overflow-hidden border border-border shadow-card" style={{ aspectRatio: `${config.receipt.width} / ${config.receipt.height}`, borderRadius: `${config.layout.cardRadius}px`, backgroundColor: config.receipt.backgroundColor, color: config.colors.text, fontSize: `${config.typography.fontSize * config.receipt.fontSizeScale}px` }}>
      <div className="px-3 pt-3 text-center">
        {config.receipt.showSuccessIcon && <span className="mx-auto grid h-9 w-9 place-items-center rounded-full" style={{ backgroundColor: config.receipt.successIconColor, color: "white" }}><Check className="h-5 w-5" /></span>}
        <p className="mt-2 text-[10px] font-bold" style={{ color: config.receipt.headerColor }}>{txn.status === "success" ? "SIMULATED PAYMENT SUCCESSFUL" : `SIMULATED ${statusMeta(txn.status).label.toUpperCase()}`}</p>
        <p className="mt-1 truncate text-xs font-bold">{txn.beneficiaryName}</p>
        <p className="text-xl font-bold tabular-nums">{formatINR(txn.amount)}</p>
        <p className="text-[9px] text-muted-foreground">{date.toLocaleDateString("en-IN")} · {date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
      </div>
      {config.receipt.showRecipient && <div className="mx-3 mt-2 flex items-center gap-2 border-t border-border pt-2">{config.receipt.showLogo && <BankLogo bank={receiverBank} size="sm" />}<div className="min-w-0"><p className="text-[8px] font-semibold text-muted-foreground">PAID TO · DEMO</p><p className="truncate text-[9px] font-medium">{txn.beneficiaryName}</p><p className="truncate text-[8px] text-muted-foreground">{txn.upiId ? `UPI ID: ${txn.upiId}` : `${receiverBank?.name ?? txn.bankName} · ${txn.accountNumber ? maskPhonePeAccount(txn.accountNumber) : ""}`}</p></div></div>}
      {config.receipt.showSource && <div className="mx-3 mt-2 flex items-center gap-2 border-t border-border pt-2">{config.receipt.showLogo && <BankLogo bank={senderBank} size="sm" />}<div className="min-w-0"><p className="text-[8px] font-semibold text-muted-foreground">{config.receipt.labels.debitedFrom.toUpperCase()} · DEMO</p><p className="truncate text-[9px] font-medium">{senderBank?.name ?? txn.fromBankName ?? "Source account"}</p><p className="truncate text-[8px] text-muted-foreground">{maskPhonePeAccount(txn.fromAccountMasked) || "Account number not available"}</p></div></div>}
      {config.receipt.showTransaction && <div className="mx-3 mt-2 space-y-1 border-t border-border pt-2 text-[8px]"><div className="flex justify-between gap-1"><span className="text-muted-foreground">{config.receipt.labels.transactionId}</span><span className="truncate">{txn.txnId || "Not provided"}</span></div><div className="flex justify-between gap-1"><span className="text-muted-foreground">{config.receipt.labels.reference}</span><span className="truncate">{txn.utr || "Not provided"}</span></div></div>}
      {config.receipt.showDateTime && <div className="mx-3 mt-2 flex justify-between gap-1 border-t border-border pt-2 text-[8px]"><span className="text-muted-foreground">{config.receipt.labels.dateTime}</span><span>{date.toLocaleDateString("en-IN")} · {date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></div>}
      {(config.receipt.showPaymentMethod || config.receipt.showStatus) && <div className="mx-3 mt-1 space-y-1 text-[8px]">{config.receipt.showPaymentMethod && <div className="flex justify-between gap-1"><span className="text-muted-foreground">{config.receipt.labels.paymentMethod}</span><span>{paymentMethodLabel(txn.paymentMethod, txn.upiId)} · simulated</span></div>}{config.receipt.showStatus && <div className="flex justify-between gap-1"><span className="text-muted-foreground">{config.receipt.labels.status}</span><span>{statusMeta(txn.status).label} · simulated</span></div>}</div>}
      <div className="mt-auto px-3 pb-3 pt-2 text-center text-[8px] font-bold leading-tight" style={{ color: config.colors.error }}>{settings.appName || "Application"}<br />SIMULATED TRANSACTION RECEIPT · NOT BANK CONFIRMED<br /><span className="font-normal">{config.receipt.footer}</span></div>
    </article>
    {!previewMode && <div className="mx-auto mt-3 max-w-[340px]"><Button type="button" variant="outline" className="w-full" onClick={() => void shareReceipt(txn, { demo: true })}><Share2 className="h-4 w-4" />Share simulated receipt</Button></div>}
  </div></Frame>;
}

function CopyRow({ label, value, onCopy }: { label: string; value: string; onCopy: () => void }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2"><div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-all text-sm font-medium">{value}</p></div><Button type="button" variant="ghost" size="icon" aria-label={`Copy ${label}`} onClick={onCopy} className="h-9 w-9 shrink-0 text-primary"><Copy className="h-4 w-4" /></Button></div>;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 text-sm"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium">{value}</span></div>;
}

function ActionButton({ label, icon, to, onClick }: { label: string; icon: React.ReactNode; to?: "/history"; onClick?: () => void }) {
  const content = <><span className="mx-auto grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-primary">{icon}</span><span className="block text-center text-[10px] font-medium leading-tight">{label}</span></>;
  return to ? <Link to={to} className="flex min-w-0 flex-col items-center gap-2">{content}</Link> : <Button type="button" variant="ghost" onClick={onClick} className="flex h-auto min-w-0 flex-col gap-2 rounded-none px-0 py-0">{content}</Button>;
}

function PromoStrip({ config }: { config: PhonePeConfig }) {
  const promos = config.promos.filter((promo) => promo.enabled && promo.mediaUrl);
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (config.layout.randomPromo && promos.length > 1) setIndex(Math.floor(Math.random() * promos.length));
  }, [config.layout.randomPromo, promos.length]);
  const item = promos.length ? promos[index % promos.length] : null;
  if (!item) return null;
  return <section className="overflow-hidden rounded-[var(--pe-radius)] border border-border bg-card p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="min-w-0 truncate text-xs font-semibold">{item.title || "Featured offer · Demo"}</p>{promos.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label="Next promotion" onClick={() => setIndex((current) => (current + 1) % promos.length)}><ChevronRight className="h-4 w-4" /></Button>}</div>{item.mediaType === "video" ? <video src={item.mediaUrl} controls playsInline className="max-h-64 w-full rounded-md object-cover" /> : <img src={item.mediaUrl} alt={item.title || "Configured demo promotion"} className="max-h-64 w-full rounded-md object-cover" />}{item.subtitle && <p className="mt-2 text-xs text-muted-foreground">{item.subtitle}</p>}</section>;
}