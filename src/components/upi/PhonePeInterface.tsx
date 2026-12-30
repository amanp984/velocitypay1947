import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  ChevronLeft,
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
  MapPin,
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
  Pause,
  Play,
  MoreHorizontal,
  RefreshCw,
} from "lucide-react";
import { cloneElement, createContext, isValidElement, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { BankLogo } from "@/components/upi/BankLogo";
import { useBankRecord } from "@/hooks/use-bank-record";
import { getBankByName } from "@/lib/banks";
import { DEFAULT_PHONE_PE_CONFIG, FONTS, normalizeBrandingConfig, type AppSettings, type PhonePeAction, type PhonePeConfig, type PhonePePromo } from "@/lib/app-settings";
import { formatINR, setDraft, buildDraftFrom, type Transaction } from "@/lib/upi-store";
import type { MyAccount } from "@/lib/upi-store";
import { statusMeta } from "@/lib/screen-config";
import { statusUi } from "@/lib/txn-status";
import { groupTransactionsByMonth, maskPhonePeAccount } from "@/lib/pure-phone-history";
import { getPhonePeHistoryPresentation } from "@/lib/phonepe-history-presentation";
import { maskUpiId, paymentMethodLabel } from "@/lib/upi-recipient";
import { shareReceipt, shareReceiptPdf } from "@/lib/receipt-image";
import { PHONE_PE_EDITOR_LAYERS, resolvePhonePeEditorElement, type PhonePeEditorConfig, type PhonePeEditorScreen, type PhonePeEditorViewport } from "@/lib/phone-pe-visual-editor";
import { getPhonePeFailureTitle, shouldUsePhonePeFailedReceipt } from "@/lib/phone-pe-failure";
import { calculateEqualSplit } from "@/lib/split-expense";
import { TrxnIntFailure } from "@/components/upi/TrxnIntFailure";
import { AppBrandingLockup } from "@/components/upi/AppBranding";
import { PhonePeHomeIllustration, type PhonePeHomeIllustrationKind } from "@/components/upi/PhonePeHomeIllustrations";
import type { PhonePeHomeIconId } from "@/lib/phonepe-home-icons";

type EditorContextValue = {
  config: PhonePeEditorConfig;
  screen: PhonePeEditorScreen;
  viewport: PhonePeEditorViewport;
  selectedId: string | null;
  editable: boolean;
  onSelect: (id: string) => void;
  onChange: (id: string, patch: Record<string, unknown>) => void;
  onGuideChange: (guides: { x: boolean; y: boolean }) => void;
  onGestureStart: () => void;
  onGestureEnd: () => void;
};

const EditorContext = createContext<EditorContextValue | null>(null);

export function PhonePeEditorProvider({ value, children }: { value: EditorContextValue; children: ReactNode }) {
  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

function customerEditorContext(config: PhonePeEditorConfig, screen: PhonePeEditorScreen, viewport: PhonePeEditorViewport = "standardMobile"): EditorContextValue {
  return { config, screen, viewport, selectedId: null, editable: false, onSelect: () => undefined, onChange: () => undefined, onGuideChange: () => undefined, onGestureStart: () => undefined, onGestureEnd: () => undefined };
}

function useResponsiveEditorViewport(): PhonePeEditorViewport {
  const [viewport, setViewport] = useState<PhonePeEditorViewport>("standardMobile");
  useEffect(() => {
    const updateViewport = () => setViewport(window.innerWidth >= 1024 ? "desktop" : window.innerWidth >= 768 ? "tablet" : window.innerWidth <= 350 ? "smallMobile" : window.innerWidth >= 410 ? "largeMobile" : "standardMobile");
    updateViewport();
    window.addEventListener("resize", updateViewport, { passive: true });
    return () => window.removeEventListener("resize", updateViewport);
  }, []);
  return viewport;
}

function PhonePeEditorLayer({ id, children, screen, inline = false, className = "" }: { id: string; children: ReactNode; screen?: PhonePeEditorScreen; inline?: boolean; className?: string }) {
  const editor = useContext(EditorContext);
  if (!editor) return <>{children}</>;
  const targetScreen = screen ?? editor.screen;
  const movable = PHONE_PE_EDITOR_LAYERS[targetScreen].find((layer) => layer.id === id)?.movable !== false;
  const rendered: ReactNode[] = [<EditorLayerItem key={id} id={id} screen={targetScreen} movable={movable} inline={inline} className={className}>{children}</EditorLayerItem>];
  const element = resolvePhonePeEditorElement(editor.config, targetScreen, id, editor.viewport);
  for (let index = 0; index < Math.min(5, element.duplicateCount ?? 0); index += 1) {
    const duplicateId = `${id}--copy-${index + 1}`;
    rendered.push(<EditorLayerItem key={duplicateId} id={duplicateId} screen={targetScreen} movable={movable} inline={inline} className={className}>{children}</EditorLayerItem>);
  }
  return <>{rendered}</>;
}

function PhonePePoweredByBrand({ settings, id, screen, textClassName, imageClassName }: {
  settings: AppSettings;
  id: string;
  screen: PhonePeEditorScreen;
  textClassName?: string;
  imageClassName?: string;
}) {
  if (settings.phonePePoweredByImageUrl) {
    return <img
      src={settings.phonePePoweredByImageUrl}
      alt="Powered By image"
      width={240}
      height={72}
      loading="lazy"
      decoding="async"
      className={imageClassName ?? "mx-auto mb-1 block h-auto max-h-14 max-w-full w-auto object-contain"}
    />;
  }
  return <PhonePeEditorLayer id={id} screen={screen}>
    <span className={textClassName ?? "mb-1 block font-medium"}>{settings.appName || "Application"}</span>
  </PhonePeEditorLayer>;
}

function EditorLayerItem({ id, children, screen, movable, inline, className = "" }: { id: string; children: ReactNode; screen: PhonePeEditorScreen; movable: boolean; inline: boolean; className?: string }) {
  const editor = useContext(EditorContext);
  const element = editor ? resolvePhonePeEditorElement(editor.config, screen, id, editor.viewport) : undefined;
  const [inlineEditing, setInlineEditing] = useState(false);
  const [inlineText, setInlineText] = useState("");
  useEffect(() => setInlineText(element?.content ?? ""), [element?.content, id]);
  if (!editor || !element) return <>{children}</>;
  const baseId = id.replace(/--copy-\d+$/, "");
  const textLayer = PHONE_PE_EDITOR_LAYERS[screen].find((item) => item.id === baseId)?.kind === "text" || /^home\.action\.[a-z0-9.-]+\.label$/i.test(baseId);
  if (element.visible === false) return null;
  const style: CSSProperties = {
    position: "relative",
    boxSizing: "border-box",
    left: movable && element.x ? `${element.x}${element.xUnit ?? "px"}` : undefined,
    top: movable && element.y ? `${element.y}${element.yUnit ?? "px"}` : undefined,
    transform: element.rotation ? `rotate(${element.rotation}deg)` : undefined,
    width: element.width ? element.widthUnit === "%" ? `${element.width}%` : `${element.width}px` : undefined,
    height: element.height !== undefined ? `${element.height}${element.heightUnit === "%" ? "%" : "px"}` : undefined,
    margin: element.margin,
    padding: element.padding,
    textAlign: element.align === "center" ? "center" : element.align === "end" ? "right" : element.align === "start" ? "left" : undefined,
    display: inline ? "inline-block" : element.verticalAlign ? "flex" : element.width !== undefined || element.height !== undefined ? "block" : undefined,
    alignItems: element.verticalAlign === "center" ? "center" : element.verticalAlign === "end" ? "flex-end" : element.verticalAlign === "start" ? "flex-start" : undefined,
    zIndex: element.zIndex,
    fontSize: element.fontSize ? `${element.fontSize}px` : undefined,
    fontWeight: element.fontWeight,
    fontFamily: element.fontFamily ? FONTS[element.fontFamily]?.family : undefined,
    fontStyle: element.italic ? "italic" : undefined,
    letterSpacing: element.letterSpacing !== undefined ? `${element.letterSpacing}px` : undefined,
    lineHeight: element.lineHeight,
    whiteSpace: element.textWrap === "nowrap" ? "nowrap" : "normal",
    maxWidth: element.maxWidth !== undefined ? `${element.maxWidth}%` : undefined,
    textTransform: element.textTransform,
    textDecoration: element.textDecoration,
    color: element.color,
    backgroundColor: element.backgroundColor,
    borderRadius: element.borderRadius !== undefined ? `${element.borderRadius}px` : undefined,
    border: element.borderColor ? `1px solid ${element.borderColor}` : undefined,
    boxShadow: element.shadow && element.shadow !== "none" ? `var(--shadow-card)` : undefined,
    outline: editor.selectedId === id ? "2px solid var(--primary)" : undefined,
    outlineOffset: editor.selectedId === id ? "2px" : undefined,
    touchAction: editor.editable && movable ? "none" : undefined,
    cursor: editor.editable && movable ? element.locked ? "not-allowed" : "grab" : undefined,
    opacity: editor.editable && element.locked ? 0.72 : undefined,
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!editor.editable || element.locked || inlineEditing || (textLayer && event.detail >= 2)) return;
    if (!movable) {
      event.stopPropagation();
      editor.onSelect(id);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    editor.onSelect(id);
    editor.onGestureStart();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragX = String(event.clientX);
    event.currentTarget.dataset.dragY = String(event.clientY);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId) || element.locked) return;
    const lastX = Number(event.currentTarget.dataset.dragX || event.clientX);
    const lastY = Number(event.currentTarget.dataset.dragY || event.clientY);
    const parentRect = event.currentTarget.parentElement?.getBoundingClientRect();
    const responsiveX = Boolean(parentRect?.width);
    const responsiveY = Boolean(parentRect?.height);
    const baseX = element.xUnit === "%" ? element.x ?? 0 : responsiveX ? ((element.x ?? 0) / (parentRect?.width ?? 1)) * 100 : element.x ?? 0;
    const baseY = element.yUnit === "%" ? element.y ?? 0 : responsiveY ? ((element.y ?? 0) / (parentRect?.height ?? 1)) * 100 : element.y ?? 0;
    const nextX = baseX + (responsiveX ? ((event.clientX - lastX) / (parentRect?.width ?? 1)) * 100 : event.clientX - lastX);
    const nextY = baseY + (responsiveY ? ((event.clientY - lastY) / (parentRect?.height ?? 1)) * 100 : event.clientY - lastY);
    event.currentTarget.dataset.dragX = String(event.clientX);
    event.currentTarget.dataset.dragY = String(event.clientY);
    const rect = event.currentTarget.getBoundingClientRect();
    const centerX = parentRect ? parentRect.left + parentRect.width / 2 : window.innerWidth / 2;
    const centerY = parentRect ? parentRect.top + parentRect.height / 2 : window.innerHeight / 2;
    const originX = Math.abs(nextX) < 1;
    const originY = Math.abs(nextY) < 1;
    editor.onGuideChange({ x: originX || Math.abs(rect.left + rect.width / 2 - centerX) < 7, y: originY || Math.abs(rect.top + rect.height / 2 - centerY) < 7 });
    editor.onChange(id, { x: originX ? 0 : nextX, y: originY ? 0 : nextY, xUnit: responsiveX ? "%" : "px", yUnit: responsiveY ? "%" : "px" });
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    editor.onGuideChange({ x: false, y: false });
    editor.onGestureEnd();
  };
  const onResizeStart = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!editor.editable || element.locked) return;
    event.preventDefault();
    event.stopPropagation();
    editor.onSelect(id);
    editor.onGestureStart();
    const wrapper = event.currentTarget.parentElement;
    const container = wrapper?.parentElement?.getBoundingClientRect();
    const bounds = wrapper?.getBoundingClientRect();
    event.currentTarget.dataset.startX = String(event.clientX);
    event.currentTarget.dataset.startY = String(event.clientY);
    event.currentTarget.dataset.startWidth = String(bounds?.width ?? 160);
    event.currentTarget.dataset.startHeight = String(bounds?.height ?? 48);
    event.currentTarget.dataset.containerWidth = String(container?.width ?? 0);
    event.currentTarget.dataset.containerHeight = String(container?.height ?? 0);
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const onResizeMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const startX = Number(event.currentTarget.dataset.startX);
    const startY = Number(event.currentTarget.dataset.startY);
    const startWidth = Number(event.currentTarget.dataset.startWidth);
    const startHeight = Number(event.currentTarget.dataset.startHeight);
    const containerWidth = Number(event.currentTarget.dataset.containerWidth);
    const containerHeight = Number(event.currentTarget.dataset.containerHeight);
    if (![startX, startY, startWidth, startHeight].every(Number.isFinite)) return;
    const widthPx = Math.max(32, startWidth + event.clientX - startX);
    const heightPx = Math.max(32, startHeight + event.clientY - startY);
    const percentageWidth = containerWidth > 0;
    const percentageHeight = containerHeight > 0;
    editor.onChange(id, {
      width: percentageWidth ? (widthPx / containerWidth) * 100 : widthPx,
      widthUnit: percentageWidth ? "%" : "px",
      height: percentageHeight ? (heightPx / containerHeight) * 100 : heightPx,
      heightUnit: percentageHeight ? "%" : "px",
    });
  };
  const onResizeEnd = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    editor.onGestureEnd();
  };
  const onDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!editor.editable || !textLayer || element.locked || element.content === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    setInlineText(element.content);
    setInlineEditing(true);
    event.currentTarget.contentEditable = "true";
    event.currentTarget.focus();
  };
  const finishInlineEdit = () => {
    if (textLayer && inlineText !== element.content) editor.onChange(id, { content: inlineText });
    setInlineEditing(false);
  };
  return <div className={`phone-pe-editor-layer ${className}`} data-phone-pe-editor-id={id} data-phone-pe-image-fit={element.imageFit} data-editor-selected={editor.editable && editor.selectedId === id || undefined} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onDoubleClick={onDoubleClick} onInput={(event) => { if (inlineEditing) setInlineText(event.currentTarget.textContent ?? ""); }} onBlur={inlineEditing ? finishInlineEdit : undefined} onKeyDown={(event) => { if (event.key === "Escape" && inlineEditing) { setInlineText(element.content ?? ""); setInlineEditing(false); event.currentTarget.blur(); } }} contentEditable={editor.editable && inlineEditing && textLayer} suppressContentEditableWarning style={style}>
    {element.content !== undefined && isValidElement(children) ? cloneElement(children, {}, element.content) : children}
    {editor.editable && editor.selectedId === id && !element.locked && !inlineEditing && <Button type="button" variant="outline" size="icon" aria-label={`Resize ${PHONE_PE_EDITOR_LAYERS[screen].find((layer) => layer.id === baseId)?.label ?? "selected layer"}`} onPointerDown={onResizeStart} onPointerMove={onResizeMove} onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd} className="absolute -bottom-2 -right-2 z-30 h-5 w-5 touch-none rounded-sm border-primary bg-background p-0 text-primary shadow-sm" style={{ cursor: "nwse-resize" }}><span aria-hidden="true" className="h-2 w-2 border-b-2 border-r-2 border-current" /></Button>}
  </div>;
}

type AppRoute = "/" | "/pay-anyone" | "/to-bank" | "/manage-accounts" | "/balance" | "/phonepe-wallet" | "/recharge" | "/explore" | "/alerts" | "/scan" | "/history";
const ROUTES = new Set<AppRoute>(["/", "/pay-anyone", "/to-bank", "/manage-accounts", "/balance", "/phonepe-wallet", "/recharge", "/explore", "/alerts", "/scan", "/history"]);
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

function applicationReferenceLabel(config: PhonePeConfig): string {
  return config.receipt.labels.transactionId === "Demo Transaction ID"
    ? "Application transaction reference"
    : config.receipt.labels.transactionId;
}

function Frame({ settings, children, previewMode = false, editorScreen = "home", onClickCapture }: { settings: AppSettings; children: React.ReactNode; previewMode?: boolean; editorScreen?: PhonePeEditorScreen; onClickCapture?: React.MouseEventHandler<HTMLDivElement> }) {
  const config = settings.phonePeConfig;
  const inheritedEditor = useContext(EditorContext);
  const responsiveViewport = useResponsiveEditorViewport();
  const editor = inheritedEditor ?? customerEditorContext(config.editor, editorScreen, responsiveViewport);
  const adminEditing = inheritedEditor?.editable === true;
  const viewportWidth: Record<PhonePeEditorViewport, number> = { smallMobile: 320, standardMobile: 390, largeMobile: 430, tablet: 768, desktop: 1024 };
  const stopPreviewLinks: React.MouseEventHandler<HTMLDivElement> | undefined = previewMode ? (event) => { if ((event.target as HTMLElement).closest("a")) event.preventDefault(); onClickCapture?.(event); } : onClickCapture;
  return <PhonePeEditorProvider value={editor}><div className={`app-screen ${previewMode ? "app-screen-preview" : ""} phone-pe-page mx-auto min-h-screen w-full ${adminEditing ? "" : "max-w-md"} ${previewMode ? "" : editorScreen === "details" ? "pb-safe" : "pb-24"}`} onClickCapture={stopPreviewLinks} style={{ ...phonePeStyle(config), maxWidth: adminEditing ? `${viewportWidth[editor.viewport]}px` : undefined }}>{children}</div></PhonePeEditorProvider>;
}

function PhonePeBranding({ settings, screen, className = "", foregroundColor }: { settings: AppSettings; screen: PhonePeEditorScreen; className?: string; foregroundColor?: string }) {
  const branding = normalizeBrandingConfig(settings.branding);
  const height = Math.max(52, branding.logoSize + branding.headerSpacing * 2);
  return <div className={`app-branding-lockup relative w-full overflow-hidden ${className}`} style={{ height: `${height}px`, color: branding.brandColor || foregroundColor || "var(--foreground)", fontFamily: FONTS[branding.fontKey]?.family ?? FONTS.jakarta.family }}>
    {branding.logoVisible && settings.appLogoUrl && <span className="phone-pe-logo-anchor absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${branding.logoX}%`, top: `${branding.logoY}%`, width: `${branding.logoSize}px`, height: `${branding.logoSize}px` }}><PhonePeEditorLayer id={`${screen}.brand.logo`} screen={screen}><img src={settings.appLogoUrl} alt="" aria-hidden="true" className="pointer-events-none h-full w-full object-contain" /></PhonePeEditorLayer></span>}
    <div className="absolute max-w-[42%] -translate-x-1/2 -translate-y-1/2 leading-tight" style={{ left: `${branding.nameX}%`, top: `${branding.nameY}%`, textAlign: branding.textAlignment, fontSize: `${branding.fontSize}px`, fontWeight: branding.fontWeight }}>
      <PhonePeEditorLayer id={`${screen}.brand.name`} screen={screen}><p className="truncate">{settings.appName || "Application"}</p></PhonePeEditorLayer>
      {branding.tagline && <PhonePeEditorLayer id={`${screen}.brand.tagline`} screen={screen}><p className="mt-0.5 truncate text-[0.72em] font-normal opacity-75">{branding.tagline}</p></PhonePeEditorLayer>}
    </div>
  </div>;
}

export function PhonePeHome({ settings, recentTransaction, previewMode = false }: { settings: AppSettings; recentTransaction?: Transaction; previewMode?: boolean }) {
  const config = settings.phonePeConfig;
  const homeCopy = {
    heroEyebrow: config.copy.heroEyebrow === "Switch on Auto Top-up on UPI Lite" ? DEFAULT_PHONE_PE_CONFIG.copy.heroEyebrow : config.copy.heroEyebrow,
    heroTitle: config.copy.heroTitle === "Never run out of balance" ? DEFAULT_PHONE_PE_CONFIG.copy.heroTitle : config.copy.heroTitle,
    heroSubtitle: config.copy.heroSubtitle === "A demo balance for your everyday payments" ? DEFAULT_PHONE_PE_CONFIG.copy.heroSubtitle : config.copy.heroSubtitle,
    heroButton: config.copy.heroButton === "Explore demo balance" ? DEFAULT_PHONE_PE_CONFIG.copy.heroButton : config.copy.heroButton,
    offersTitle: config.copy.offersTitle === "Featured offers" ? DEFAULT_PHONE_PE_CONFIG.copy.offersTitle : config.copy.offersTitle,
  };
  const configuredPromos = config.promos.filter((promo) => promo.enabled);
  const demoPromos: PhonePePromo[] = [
    { id: "demo-mutual-fund", title: "Daily Mutual Fund SIP @ ₹10", subtitle: "Illustrative preview only · no real investment product is available.", mediaUrl: "", mediaType: "image", enabled: true },
    { id: "demo-investment", title: "Explore Investment", subtitle: "Demo preview only · no investment can be purchased.", mediaUrl: "", mediaType: "image", enabled: true },
  ];
  const promoItems = [...demoPromos, ...configuredPromos].slice(0, 12);
  const [promoIndex, setPromoIndex] = useState(0);
  const [promoAutoplay, setPromoAutoplay] = useState(false);
  const promoRailRef = useRef<HTMLDivElement>(null);
  const motionEnabled = settings.animationsEnabled && config.layout.animationSpeed !== "none";
  useEffect(() => {
    if (config.layout.randomPromo && promoItems.length > 1) setPromoIndex(Math.floor(Math.random() * promoItems.length));
  }, [config.layout.randomPromo, promoItems.length]);
  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateAutoplay = () => setPromoAutoplay(motionEnabled && !motionPreference.matches);
    updateAutoplay();
    motionPreference.addEventListener("change", updateAutoplay);
    return () => motionPreference.removeEventListener("change", updateAutoplay);
  }, [motionEnabled]);
  useEffect(() => {
    if (!promoAutoplay || promoItems.length < 2) return;
    const timer = window.setInterval(() => setPromoIndex((index) => (index + 1) % promoItems.length), 6500);
    return () => window.clearInterval(timer);
  }, [promoAutoplay, promoItems.length]);
  const safePromoIndex = promoItems.length ? promoIndex % promoItems.length : 0;
  useEffect(() => {
    const rail = promoRailRef.current;
    const card = rail?.querySelector<HTMLElement>(`[data-promo-index="${safePromoIndex}"]`);
    if (!rail || !card) return;
    const railLeft = rail.getBoundingClientRect().left;
    const cardLeft = card.getBoundingClientRect().left;
    rail.scrollTo({ left: rail.scrollLeft + cardLeft - railLeft, behavior: promoAutoplay ? "smooth" : "auto" });
  }, [safePromoIndex, promoAutoplay]);
  const handlePromoScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const rail = event.currentTarget;
    const cards = Array.from(rail.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
    let nearestIndex = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;
    const railLeft = rail.getBoundingClientRect().left;
    cards.forEach((card, index) => {
      const distance = Math.abs(card.getBoundingClientRect().left - railLeft);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });
    setPromoIndex((current) => current === nearestIndex ? current : nearestIndex);
  };
  const movePromo = (direction: -1 | 1) => {
    setPromoAutoplay(false);
    setPromoIndex((index) => (index + direction + promoItems.length) % promoItems.length);
  };
  const billActions = [
    { id: "mobile", label: "Mobile Recharge", illustration: "billMobile", route: "/recharge" as const },
    { id: "rent", label: "Rent via Credit Card", illustration: "billRent", route: "/recharge" as const },
    { id: "electricity", label: "Electricity Bill", illustration: "billElectricity", route: "/recharge" as const },
    { id: "loan", label: "Loan Repayment", illustration: "billLoan", route: "/recharge" as const },
  ] satisfies { id: string; label: string; illustration: PhonePeHomeIllustrationKind; route: AppRoute }[];
  const loanActions = [
    { id: "personal", label: "Personal Loan", icon: Coins },
    { id: "mutual", label: "Mutual Funds Loan", icon: Landmark },
    { id: "gold", label: "Gold Loan", icon: Coins },
    { id: "score", label: "Credit Score", icon: CreditCard },
  ];
  const sections = config.sections;
  return <Frame settings={settings} previewMode={previewMode} editorScreen="home">
    <div className={`phone-pe-home ${motionEnabled ? "" : "phone-pe-motion-off"}`}>
      {sections.home && <>
      <PhonePeEditorLayer id="home.hero"><section className="phone-pe-hero relative isolate flex flex-col justify-between overflow-hidden px-5 pb-5 pt-0 text-primary-foreground" style={{ minHeight: `${config.layout.heroHeight}px`, "--pe-hero-brand": settings.branding.headerBackground || config.colors.primary } as CSSProperties}>
        {config.layout.heroImageUrl && <><img src={config.layout.heroImageUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" /><span aria-hidden="true" className="absolute inset-0" style={{ backgroundColor: config.colors.primary, opacity: 0.76 }} /></>}
        <div className="phone-pe-market-visual" aria-hidden="true">
          <div className="phone-pe-market-grid" />
          <div className="phone-pe-market-line phone-pe-market-line-primary" />
          <div className="phone-pe-market-line phone-pe-market-line-secondary" />
          <div className="phone-pe-market-candles">{[
            { height: 48, body: 38, delay: 0, tone: "up" },
            { height: 67, body: 44, delay: 180, tone: "up" },
            { height: 42, body: 30, delay: 360, tone: "down" },
            { height: 74, body: 50, delay: 540, tone: "up" },
            { height: 57, body: 36, delay: 720, tone: "down" },
            { height: 84, body: 55, delay: 900, tone: "up" },
            { height: 63, body: 40, delay: 1080, tone: "up" },
            { height: 92, body: 58, delay: 1260, tone: "up" },
          ].map((candle, index) => <span key={index} className={`phone-pe-market-candle phone-pe-market-candle-${candle.tone}`} style={{ height: `${candle.height}%`, animationDelay: `${candle.delay}ms` }}><span style={{ height: `${candle.body}%` }} /></span>)}</div>
        </div>
        <div className="relative z-10 flex items-center justify-between" style={{ minHeight: `${config.layout.headerHeight}px` }}>
      <PhonePeEditorLayer id="home.brand" className="min-w-0 flex-1"><Link to="/" className="min-w-0 flex-1 font-semibold" aria-label={`${settings.appName} demo home`}><PhonePeBranding settings={settings} screen="home" foregroundColor="var(--primary-foreground)" /></Link></PhonePeEditorLayer>
          <div className="flex shrink-0 items-center gap-1">
            <PhonePeEditorLayer id="home.search"><Link to="/pay-anyone" aria-label="Search people to pay" title="Search" className="grid h-9 w-9 place-items-center rounded-full hover:bg-primary-foreground/10"><PhonePeEditorLayer id="home.search.icon"><Search className="h-5 w-5" /></PhonePeEditorLayer></Link></PhonePeEditorLayer>
            <PhonePeEditorLayer id="home.notifications"><Link to="/alerts" aria-label="Notifications" title="Notifications" className="grid h-9 w-9 place-items-center rounded-full hover:bg-primary-foreground/10"><PhonePeEditorLayer id="home.notifications.icon"><Bell className="h-5 w-5" /></PhonePeEditorLayer></Link></PhonePeEditorLayer>
            <PhonePeEditorLayer id="home.help"><Button type="button" variant="ghost" size="icon" aria-label="Help" title="Help" onClick={() => toast.info(config.copy.supportDescription)} className="h-9 w-9 rounded-full text-primary-foreground hover:bg-primary-foreground/10"><PhonePeEditorLayer id="home.help.icon"><HelpCircle className="h-5 w-5" /></PhonePeEditorLayer></Button></PhonePeEditorLayer>
          </div>
        </div>
        <div className="relative z-10 pb-4 text-center">
          <PhonePeEditorLayer id="home.eyebrow"><p className="phone-pe-hero-eyebrow text-sm font-semibold">{homeCopy.heroEyebrow}</p></PhonePeEditorLayer>
          <PhonePeEditorLayer id="home.title"><h1 className="mt-1 text-2xl font-bold leading-tight">{homeCopy.heroTitle}</h1></PhonePeEditorLayer>
          <PhonePeEditorLayer id="home.subtitle"><p className="mt-2 text-sm opacity-80">{homeCopy.heroSubtitle}</p></PhonePeEditorLayer>
          <PhonePeEditorLayer id="home.heroButton"><Link to="/balance" className="phone-pe-hero-cta mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold" style={{ borderRadius: `${config.layout.buttonRadius}px` }}><PhonePeEditorLayer id="home.heroButton.label"><span>{homeCopy.heroButton}</span></PhonePeEditorLayer><PhonePeEditorLayer id="home.heroButton.icon"><ArrowRight className="h-4 w-4" /></PhonePeEditorLayer></Link></PhonePeEditorLayer>
        </div>
        <PhonePeEditorLayer id="home.hero.demoNotice"><p className="phone-pe-market-caption">{"\n"}</p></PhonePeEditorLayer>
      </section></PhonePeEditorLayer>

      {config.homeContent.transfers && <PhonePeEditorLayer id="home.transfers"><PhoneSection settings={settings} title={config.copy.transfersTitle} titleId="home.transfersTitle" actionId="home.transfers.action" actionLabel="Browse tools" actionTo="/explore">
        <PhonePeEditorLayer id="home.transferActions"><div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${config.layout.homeColumns}, minmax(0, 1fr))` }}>
          {config.actions.filter((action) => action.enabled).map((action) => <TransferAction key={action.id} action={action} settings={settings} />)}
        </div></PhonePeEditorLayer>
      </PhoneSection></PhonePeEditorLayer>}

      {config.homeContent.offers && <PhonePeEditorLayer id="home.offers"><PhoneSection settings={settings} title={homeCopy.offersTitle} titleId="home.offersTitle" actionId="home.offers.action" actionLabel="Browse tools" actionTo="/explore" compact>
        <div className="mb-2 flex items-center justify-between gap-2">
          <PhonePeEditorLayer id="home.promo.disclosure"><p className="text-[10px] leading-tight text-muted-foreground">{"\u00a0investment products"}</p></PhonePeEditorLayer>
          <div className="flex shrink-0 items-center gap-1">
            <span className="px-1 text-[10px] tabular-nums text-muted-foreground" aria-live="polite">{safePromoIndex + 1} / {promoItems.length}</span>
            <Button type="button" variant="ghost" size="icon" aria-label="Previous promotion" onClick={() => movePromo(-1)} className="h-8 w-8"><ChevronLeft className="h-4 w-4" /></Button>
            <Button type="button" variant="ghost" size="icon" aria-label={promoAutoplay ? "Pause promotions" : "Play promotions"} disabled={!motionEnabled} onClick={() => setPromoAutoplay((playing) => !playing)} className="h-8 w-8">{promoAutoplay ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Button>
            <Button type="button" variant="ghost" size="icon" aria-label="Next promotion" onClick={() => movePromo(1)} className="h-8 w-8"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
        <PhonePeEditorLayer id="home.promo"><div ref={promoRailRef} onScroll={handlePromoScroll} onPointerDown={() => setPromoAutoplay(false)} onWheel={() => setPromoAutoplay(false)} className="phone-pe-promo-rail no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
          {promoItems.map((promo, index) => {
            const PromoIcon = index % 2 === 0 ? Coins : Clock3;
            return <article key={promo.id} data-promo-index={index} className="phone-pe-promo-card flex min-w-[82%] snap-start items-center gap-3 overflow-hidden rounded-xl border border-border bg-card p-3">
              {promo.mediaUrl && promo.mediaType === "video" ? <video src={promo.mediaUrl} className="h-14 w-16 shrink-0 rounded-lg object-cover" muted playsInline controls preload="none" width={64} height={56} /> : promo.mediaUrl ? <img src={promo.mediaUrl} alt={promo.title || "Configured promotion"} className="h-14 w-16 shrink-0 rounded-lg object-cover" loading="lazy" decoding="async" width={64} height={56} /> : <span className="phone-pe-service-icon grid h-12 w-12 shrink-0 place-items-center rounded-full text-primary-foreground"><PromoIcon className="h-5 w-5" /></span>}
              <span className="min-w-0">{index === 0 ? <PhonePeEditorLayer id="home.promo.title"><span className="block truncate text-xs font-semibold">{promo.title}</span></PhonePeEditorLayer> : <span className="block truncate text-xs font-semibold">{promo.title}</span>}{index === 0 ? <PhonePeEditorLayer id="home.promo.subtitle"><span className="mt-0.5 block line-clamp-2 text-[10px] leading-snug text-muted-foreground">{promo.subtitle}</span></PhonePeEditorLayer> : <span className="mt-0.5 block line-clamp-2 text-[10px] leading-snug text-muted-foreground">{promo.subtitle}</span>}</span>
            </article>;
          })}
        </div></PhonePeEditorLayer>
      </PhoneSection></PhonePeEditorLayer>}

      {recentTransaction && <PhonePeEditorLayer id="home.latestReference"><section className="border-b border-border px-5 py-4">
        <div className="mb-2 flex items-center justify-between gap-3"><h2 className="text-sm font-bold">Recent test activity</h2><Link to="/history" className="shrink-0 text-xs font-semibold text-primary">View all</Link></div>
        <Link to="/history/$txnId" params={{ txnId: recentTransaction.id }} aria-label={`Open ${recentTransaction.beneficiaryName} transaction, application reference ${recentTransaction.txnId}`} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border bg-card px-3 py-3">
          <div className="min-w-0"><PhonePeEditorLayer id="home.latestReference.name"><span className="block truncate text-sm font-semibold">{recentTransaction.beneficiaryName}</span></PhonePeEditorLayer><PhonePeEditorLayer id="home.latestReference.value"><span className="mt-1 block break-all text-[10px] text-muted-foreground">Application reference · {recentTransaction.txnId}</span></PhonePeEditorLayer></div>
          <span className="shrink-0 text-right text-sm font-bold tabular-nums">{recentTransaction.type === "received" ? "+" : "−"}{formatINR(recentTransaction.amount)}</span>
        </Link>
      </section></PhonePeEditorLayer>}

      {config.homeContent.bills && <PhonePeEditorLayer id="home.bills"><PhoneSection settings={settings} title={config.copy.billsTitle} titleId="home.billsTitle">
        <div className="phone-pe-service-grid grid grid-cols-4 gap-2">{billActions.map(({ id, label, illustration, route }) => <Link key={label} to={route} className="phone-pe-service-tile flex min-w-0 flex-col items-center gap-2 rounded-xl px-1 py-2 text-center"><PhonePeEditorLayer id={`home.bill.${id}.icon`}><span className="phone-pe-bill-icon grid h-14 w-full max-w-20 place-items-center rounded-xl"><PhonePeHomeIllustration kind={illustration} imageUrl={settings.phonePeHomeIconUrls[`bill.${id}` as PhonePeHomeIconId] ?? ""} cropShape="rounded-square" imageTestId={`phonepe-home-icon-bill-${id}`} className="h-12 w-12" /></span></PhonePeEditorLayer><PhonePeEditorLayer id={`home.bill.${id}.label`}><span className="min-h-7 text-[11px] font-medium leading-tight">{label}</span></PhonePeEditorLayer></Link>)}</div>
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <div className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] items-center gap-2 rounded-xl border border-border bg-muted/50 px-2 py-2.5">
            <PhonePeEditorLayer id="home.bills.simDelivery.icon"><span className="grid h-12 w-12 place-items-center"><PhonePeHomeIllustration kind="sim" imageUrl={settings.phonePeHomeIconUrls.sim} cropShape="rounded-square" imageTestId="phonepe-home-icon-sim" className="h-11 w-11" /></span></PhonePeEditorLayer>
            <PhonePeEditorLayer id="home.bills.simDelivery"><div className="min-w-0">
            <PhonePeEditorLayer id="home.bills.simDelivery.title"><p className="truncate text-xs font-semibold">Get a SIM delivered · FREE</p></PhonePeEditorLayer>
            <PhonePeEditorLayer id="home.bills.simDelivery.notice"><p className="mt-0.5 text-[10px] leading-tight text-muted-foreground">Preview only · no SIM order or delivery is placed.</p></PhonePeEditorLayer>
            </div></PhonePeEditorLayer>
          </div>
          <Link to="/recharge" className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-primary"><PhonePeEditorLayer id="home.bills.simDelivery.moreLabel"><span>More</span></PhonePeEditorLayer><ChevronRight className="h-4 w-4" /></Link>
        </div>
      </PhoneSection></PhonePeEditorLayer>}

      {config.homeContent.loans && <PhonePeEditorLayer id="home.loans"><PhoneSection settings={settings} title={config.copy.loansTitle} titleId="home.loansTitle" actionId="home.loans.action" actionLabel="More" actionTo="/explore">
        <div className="phone-pe-service-grid grid grid-cols-4 gap-2">{loanActions.map(({ id, label, icon: Icon }) => <Link key={label} to="/explore" className="phone-pe-service-tile flex min-w-0 flex-col items-center gap-2 rounded-xl px-1 py-2 text-center"><PhonePeEditorLayer id={`home.loan.${id}.icon`}><span className="phone-pe-service-icon grid h-12 w-12 place-items-center rounded-full text-primary-foreground"><PhonePeHomeAsset url={settings.phonePeHomeIconUrls[`loan.${id}` as PhonePeHomeIconId] ?? ""} shape="circle" testId={`phonepe-home-icon-loan-${id}`} className="h-8 w-8"><Icon style={{ height: "var(--pe-icon-size)", width: "var(--pe-icon-size)" }} /></PhonePeHomeAsset></span></PhonePeEditorLayer><PhonePeEditorLayer id={`home.loan.${id}.label`}><span className="text-[11px] font-medium leading-tight">{label}</span></PhonePeEditorLayer></Link>)}</div>
        <Link to="/explore" className="mt-3 flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5 text-sm shadow-card"><PhonePeEditorLayer id="home.loans.moreLabel"><span>Explore simulated financial tools</span></PhonePeEditorLayer><ChevronRight className="h-4 w-4" /></Link>
      </PhoneSection></PhonePeEditorLayer>}

      {config.homeContent.metals && <PhonePeEditorLayer id="home.metals"><PhoneSection settings={settings} title={config.copy.metalsTitle} titleId="home.metalsTitle" actionId="home.metals.action" actionLabel="Explore" actionTo="/explore"><div className="no-scrollbar flex gap-2 overflow-x-auto">{(["gold", "silver", "platinum"] as const).map((metal) => <Link key={metal} to="/explore" className="phone-pe-service-tile flex min-h-20 min-w-28 shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card px-3 py-3 text-center"><PhonePeEditorLayer id={`home.metal.${metal}.icon`}><span className="phone-pe-service-icon grid h-11 w-11 place-items-center rounded-full text-primary-foreground"><PhonePeHomeAsset url={settings.phonePeHomeIconUrls[`metal.${metal}` as PhonePeHomeIconId] ?? ""} shape="circle" testId={`phonepe-home-icon-metal-${metal}`} className="h-6 w-6"><Coins className="h-5 w-5" /></PhonePeHomeAsset></span></PhonePeEditorLayer><PhonePeEditorLayer id={`home.metal.${metal}.label`}><span className="text-xs font-semibold">{metal[0]?.toUpperCase()}{metal.slice(1)}</span></PhonePeEditorLayer></Link>)}</div></PhoneSection></PhonePeEditorLayer>}
      <PhonePeEditorLayer id="home.disclosure"><p className="px-5 py-5 text-center text-[11px] text-muted-foreground">Demo interface · no actual bank or UPI transfers</p></PhonePeEditorLayer>
    </>}
    </div>
    {previewMode && config.sections.navigation && <PhonePeBottomNav settings={settings} previewMode />}
  </Frame>;
}

function TransferAction({ action, settings }: { action: PhonePeAction; settings: AppSettings }) {
  const Icon = iconComponents[action.icon as keyof typeof iconComponents] ?? Wallet;
  const route = action.id === "wallet" ? "/phonepe-wallet" : safeRoute(action.to);
  const illustration: Partial<Record<string, PhonePeHomeIllustrationKind>> = {
    Smartphone: "transferPhone",
    Landmark: "transferBank",
    Wallet: "transferWalletOffer",
    Eye: "transferWalletCard",
  };
  const illustrationKind = illustration[action.icon];
  const imageUrl = settings.phonePeHomeIconUrls[`transfer.${action.id}` as PhonePeHomeIconId] ?? "";
  return <Link to={route} className="phone-pe-service-tile flex min-w-0 flex-col items-center gap-2 rounded-xl px-1 py-2 text-center"><PhonePeEditorLayer id={`home.action.${action.id}.icon`}><span className="phone-pe-transfer-icon grid h-12 w-12 place-items-center rounded-full">{illustrationKind ? <PhonePeHomeIllustration kind={illustrationKind} imageUrl={imageUrl} cropShape="circle" imageTestId={`phonepe-home-icon-transfer-${action.id}`} className="h-10 w-10" /> : <PhonePeHomeAsset url={imageUrl} shape="circle" testId={`phonepe-home-icon-transfer-${action.id}`} className="h-10 w-10"><Icon style={{ height: "var(--pe-icon-size)", width: "var(--pe-icon-size)" }} /></PhonePeHomeAsset>}</span></PhonePeEditorLayer><PhonePeEditorLayer id={`home.action.${action.id}.label`}><span className="text-[11px] font-medium leading-tight">{action.label}</span></PhonePeEditorLayer></Link>;
}

function PhonePeHomeAsset({ url, shape, testId, className, children }: { url: string; shape: "circle" | "rounded-square"; testId?: string; className: string; children: React.ReactNode }) {
  if (!url) return children;
  return <img src={url} alt="" aria-hidden="true" width={96} height={96} data-testid={testId} loading="lazy" decoding="async" draggable={false} className={`phone-pe-home-illustration object-cover ${shape === "circle" ? "rounded-full" : "rounded-xl"} ${className}`} />;
}

function PhoneSection({ settings, title, titleId, actionId, actionLabel, actionTo, compact = false, children }: { settings: AppSettings; title: string; titleId: string; actionId?: string; actionLabel?: string; actionTo?: AppRoute; compact?: boolean; children: React.ReactNode }) {
  return <section className={`phone-pe-home-section ${compact ? "py-3" : "py-5"} border-b border-border px-5`} style={{ paddingBlock: compact ? "12px" : `${settings.phonePeConfig.layout.sectionSpacing}px` }}>
    <div className="mb-3 flex min-w-0 items-center justify-between gap-3"><PhonePeEditorLayer id={titleId}><h2 className="min-w-0 truncate text-base font-bold">{title}</h2></PhonePeEditorLayer>{actionLabel && actionTo && <Link to={actionTo} className="shrink-0 text-xs font-semibold text-primary">{actionId ? <PhonePeEditorLayer id={actionId}><span>{actionLabel}</span></PhonePeEditorLayer> : actionLabel}</Link>}</div>{children}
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
  const inheritedEditor = useContext(EditorContext);
  const viewport = useResponsiveEditorViewport();
  const editor = inheritedEditor ?? customerEditorContext(config.editor, "navigation", viewport);
  if (!config.sections.navigation || (!previewMode && (pathname.startsWith("/admin") || pathname === "/pay/amount" || pathname === "/pay/pin"))) return null;
  const tabs = config.navigation.length === 5 ? config.navigation : DEFAULT_NAV;
  return <PhonePeEditorProvider value={editor}><PhonePeEditorLayer id="navigation.bar" screen="navigation"><nav aria-label="Main navigation" className={`${previewMode ? "sticky" : "fixed"} phone-pe-nav inset-x-0 bottom-0 z-40 mx-auto grid w-full max-w-md grid-cols-5 items-end border-t border-border bg-background/95 px-1 pt-2 backdrop-blur`} style={{ minHeight: `${config.layout.navHeight}px`, paddingBottom: "max(0.45rem, env(safe-area-inset-bottom))", backgroundColor: config.colors.background }}>
    {tabs.map((tab, index) => {
      const defaultTab = DEFAULT_NAV.find((item) => item.id === tab.id) ?? DEFAULT_NAV[index] ?? DEFAULT_NAV[0];
      const Icon = iconComponents[tab.icon as keyof typeof iconComponents] ?? defaultTab.icon;
      const to = safeRoute(tab.to);
      const active = to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`);
      const scan = tab.id === "scan";
      return <PhonePeEditorLayer key={tab.id} id={`navigation.${tab.id}`} screen="navigation"><Link to={to} aria-current={active ? "page" : undefined} aria-label={tab.label} className={`phone-pe-nav-link flex min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-center ${active ? "text-primary" : "text-muted-foreground"}`}>
        <PhonePeEditorLayer id={`navigation.${tab.id}.icon`} screen="navigation"><span className={scan ? "phone-pe-scan-button -mt-5 grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground" : "grid h-6 w-8 place-items-center"}><Icon className={scan ? "h-6 w-6" : "h-5 w-5"} /></span></PhonePeEditorLayer><PhonePeEditorLayer id={`navigation.${tab.id}.label`} screen="navigation"><span className="max-w-full truncate text-[10px] font-medium">{tab.label}</span></PhonePeEditorLayer>
      </Link></PhonePeEditorLayer>;
    })}
  </nav></PhonePeEditorLayer></PhonePeEditorProvider>;
}

export function PhonePeHistory({ settings, txns, previewMode = false }: { settings: AppSettings; txns: Transaction[]; previewMode?: boolean }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [collapsedMonths, setCollapsedMonths] = useState<Set<string>>(() => new Set());
  const filtered = useMemo(() => txns.filter((txn) => {
    const search = [txn.beneficiaryName, txn.bankName, txn.upiId, txn.accountNumber, txn.note, txn.utr, txn.txnId, txn.fromBankName, txn.fromAccountMasked].filter(Boolean).join(" ").toLowerCase();
    if (query && !search.includes(query.toLowerCase())) return false;
    if (active === "Sent" && txn.type !== "sent") return false;
    if (active === "Received" && txn.type !== "received") return false;
    if (["Success", "Pending", "Processing", "Failed", "Incomplete"].includes(active ?? "") && txn.status !== active?.toLowerCase()) return false;
    return true;
  }), [txns, query, active]);
  const groups = groupTransactionsByMonth(filtered);
  const exportRows = () => {
    const rows = [["SIMULATED TRANSACTIONS · NOT BANK CONFIRMED"], ["Date", "Recipient", "Type", "Status", "Amount", "App transaction reference", "Simulated UTR / reference"], ...filtered.map((txn) => [new Date(txn.createdAt).toISOString(), txn.beneficiaryName, txn.type, txn.status, txn.amount.toFixed(2), txn.txnId, txn.utr])];
    const csv = rows.map((row) => row.map((item) => `"${String(item).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "simulated-transactions.csv"; anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const filters = ["Sent", "Received", "Success", "Pending", "Processing", "Failed", "Incomplete"];
  const config = settings.phonePeConfig;
  return <Frame settings={settings} previewMode={previewMode} editorScreen="history" onClickCapture={previewMode ? (event) => { if ((event.target as HTMLElement).closest("a")) event.preventDefault(); } : undefined}>
    <main className="min-h-[100dvh] pb-28" style={{ backgroundColor: config.history.pageBackground }}>
      <PhonePeEditorLayer id="history.heading"><header className="px-4 pb-4 pt-4">
        {config.history.showHelp && <div className="flex justify-end"><PhonePeEditorLayer id="history.help"><Link to="/alerts" aria-label="History help" className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted"><PhonePeEditorLayer id="history.help.icon"><HelpCircle className="h-6 w-6" /></PhonePeEditorLayer></Link></PhonePeEditorLayer></div>}
        <div className="mt-7 flex min-w-0 items-center justify-between gap-3"><PhonePeEditorLayer id="history.heading.text"><h1 className="min-w-0 truncate text-2xl font-bold">{config.copy.historyTitle}</h1></PhonePeEditorLayer>{config.history.showStatements && <PhonePeEditorLayer id="history.statement"><Button variant="outline" size="sm" onClick={exportRows} className="h-11 shrink-0 gap-2 rounded-full px-4 text-sm font-semibold"><PhonePeEditorLayer id="history.statement.icon"><Download className="h-4 w-4" /></PhonePeEditorLayer><PhonePeEditorLayer id="history.statement.label"><span>My Statements</span></PhonePeEditorLayer></Button></PhonePeEditorLayer>}</div>
        {config.history.showSearch && <PhonePeEditorLayer id="history.search"><div className="mt-5 flex h-14 min-w-0 items-center gap-3 rounded-full px-4" style={{ backgroundColor: config.history.searchBackground }}><PhonePeEditorLayer id="history.search.icon"><Search className="h-6 w-6 shrink-0" /></PhonePeEditorLayer><PhonePeEditorLayer id="history.search.input"><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" aria-label="Search transactions" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" /></PhonePeEditorLayer>{config.history.showFilters && <><span className="h-8 w-px shrink-0 bg-border" /><Button variant="ghost" size="icon" aria-label="Filter transactions" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)} className="h-10 w-10 shrink-0"><PhonePeEditorLayer id="history.filter.icon"><SlidersHorizontal className="h-6 w-6" /></PhonePeEditorLayer></Button></>}</div></PhonePeEditorLayer>}
        {filtersOpen && config.history.showFilters && <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">{filters.map((filter) => <Button key={filter} variant={active === filter ? "default" : "outline"} size="sm" onClick={() => setActive(active === filter ? null : filter)} className="shrink-0">{filter}</Button>)}</div>}
      </header></PhonePeEditorLayer>
      {txns.length > 0 && <PhonePeEditorLayer id="history.notice"><div className="mx-5 mb-2 rounded-md bg-muted/40 px-3 py-2 text-center text-[10px] font-semibold tracking-wide text-muted-foreground">SIMULATED TRANSACTIONS · NOT BANK CONFIRMED</div></PhonePeEditorLayer>}
      <PhonePeEditorLayer id="history.transactions">
        {groups.length ? groups.map((group) => {
          const monthCollapsed = collapsedMonths.has(group.key);
          return <section key={group.key}>
            <PhonePeEditorLayer id="history.month.summary"><div className="flex min-h-[3.25rem] items-center justify-between gap-3 px-6 py-3">
              <PhonePeEditorLayer id="history.month.heading"><h2 className="min-w-0 truncate text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">{group.label}</h2></PhonePeEditorLayer>
              <button type="button" aria-label={`${group.label} transactions`} aria-expanded={!monthCollapsed} onClick={() => setCollapsedMonths((current) => {
                const next = new Set(current);
                if (monthCollapsed) next.delete(group.key);
                else next.add(group.key);
                return next;
              })} className="flex shrink-0 items-center gap-1 rounded-md text-right text-sm font-semibold tabular-nums">
                {config.history.showMonthlyTotals && <PhonePeEditorLayer id="history.month.total"><span>{formatINR(group.total)}</span></PhonePeEditorLayer>}
                <PhonePeEditorLayer id="history.month.chevron"><ChevronRight className={`h-5 w-5 text-muted-foreground transition-transform ${monthCollapsed ? "" : "rotate-90"}`} /></PhonePeEditorLayer>
              </button>
            </div></PhonePeEditorLayer>
            {!monthCollapsed && <ul className="divide-y divide-border">{group.transactions.map((txn) => <li key={txn.id}><PhonePeHistoryRow txn={txn} config={config} /></li>)}</ul>}
          </section>;
        }) : <p className="px-5 py-16 text-center text-sm text-muted-foreground">{query || active ? "No transactions match your search." : "No saved transactions yet."}</p>}
      </PhonePeEditorLayer>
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
  const dateLabel = date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  const timeLabel = date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  const meta = statusMeta(txn.status);
  const StatusIcon = txn.status === "success" ? Check : txn.status === "failed" ? CircleAlert : Clock3;
  const transferBank = txn.type === "sent" ? senderBank : receiverBank;
  const presentation = getPhonePeHistoryPresentation(txn.status, txn.type);
  const maskedRecipient = txn.accountNumber ? maskPhonePeAccount(txn.accountNumber) : txn.upiId ? `UPI ID · ${maskUpiId(txn.upiId)}` : "";
  const recipientBankName = receiverBank?.name ?? txn.bankName;
  return <PhonePeEditorLayer id="history.row"><Link to="/history/$txnId" params={{ txnId: txn.id }} aria-label={`${txn.beneficiaryName}, ${formatINR(txn.amount)}, ${meta.label}, ${txn.type === "received" ? "credited" : "debited"}, application reference ${txn.txnId}`} className="grid min-h-[8.5rem] grid-cols-[2.75rem_minmax(0,1fr)_6.25rem] items-center gap-3 px-4 py-3 hover:bg-muted/30">
    <PhonePeEditorLayer id="history.row.receiverLogo"><span className="grid h-12 w-12 place-items-center overflow-hidden rounded-full bg-muted"><BankLogo bank={receiverBank} size="md" className="!rounded-full" /></span></PhonePeEditorLayer>
    <div className="min-w-0"><PhonePeEditorLayer id="history.row.direction"><span className="block text-sm text-muted-foreground">{txn.type === "received" ? "Received from" : "Paid to"}</span></PhonePeEditorLayer><PhonePeEditorLayer id="history.row.recipientName"><span className="block truncate text-base font-medium">{txn.beneficiaryName}</span></PhonePeEditorLayer>{config.history.showRecipientAccount && maskedRecipient && <PhonePeEditorLayer id="history.row.recipientAccount"><span className="block truncate text-[11px] text-muted-foreground">{maskedRecipient}</span></PhonePeEditorLayer>}{config.history.showRecipientBank && recipientBankName && <PhonePeEditorLayer id="history.row.recipientBank"><span className="block truncate text-[11px] text-muted-foreground">{recipientBankName}</span></PhonePeEditorLayer>}<div className="mt-1 flex min-w-0 items-center gap-1 text-xs text-muted-foreground"><PhonePeEditorLayer id="history.row.date"><span className="shrink-0">{dateLabel}</span></PhonePeEditorLayer><span aria-hidden="true">·</span><PhonePeEditorLayer id="history.row.time"><span className="truncate">{timeLabel}</span></PhonePeEditorLayer></div><PhonePeEditorLayer id="history.row.reference"><span className="mt-1 block truncate text-[10px] text-muted-foreground">App reference · {txn.txnId}</span></PhonePeEditorLayer>{presentation.statusLabel && <PhonePeEditorLayer id="history.row.status"><div className={`mt-1 inline-flex items-center gap-1 text-[10px] font-semibold ${meta.tone}`}><PhonePeEditorLayer id="history.row.statusIcon"><StatusIcon className="h-3 w-3" /></PhonePeEditorLayer><PhonePeEditorLayer id="history.row.statusLabel"><span>{presentation.statusLabel}</span></PhonePeEditorLayer></div></PhonePeEditorLayer>}</div>
    <div className="min-w-0 text-right"><PhonePeEditorLayer id="history.row.amount"><span className={`block truncate whitespace-nowrap text-base font-bold tabular-nums ${presentation.amountTone}`}>{txn.type === "received" ? "+" : "−"}{formatINR(txn.amount)}</span></PhonePeEditorLayer><div className="mt-1 flex min-w-0 items-center justify-end gap-1 text-[10px] leading-tight text-muted-foreground"><PhonePeEditorLayer id="history.row.debitedLabel"><span className="truncate">{txn.type === "received" ? "Credited to" : "Debited from"}</span></PhonePeEditorLayer><PhonePeEditorLayer id="history.row.senderLogo"><BankLogo bank={transferBank} size="sm" className="!rounded-full" /></PhonePeEditorLayer></div></div>
  </Link></PhonePeEditorLayer>;
}

export function PhonePeBalanceScreen({ settings, account, txns }: { settings: AppSettings; account: MyAccount; txns: Transaction[] }) {
  const config = settings.phonePeConfig;
  const bank = useBankRecord(account.bankId);
  const recent = [...txns].sort((left, right) => right.createdAt - left.createdAt).slice(0, 5);
  return <Frame settings={settings} editorScreen="history">
    <header className="px-5 pb-5 pt-4" style={{ backgroundColor: settings.branding.headerBackground || config.colors.primary, color: "var(--primary-foreground)" }}>
      <AppBrandingLockup settings={settings} background={false} foregroundColor="var(--primary-foreground)" className="mb-5" />
      <h1 className="text-2xl font-bold">Balance &amp; accounts</h1>
      <p className="mt-1 text-sm opacity-85">Your linked account overview</p>
    </header>
    <main className="space-y-4 px-4 py-4 pb-24">
      <section className="rounded-md border border-border bg-card p-4 shadow-card" style={{ borderRadius: `${config.layout.cardRadius}px` }}>
        <div className="flex min-w-0 items-center gap-3">
          <BankLogo bank={bank} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{bank?.name ?? account.bankName}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{account.holderName} · •••• {account.accountNumber.slice(-4)}</p>
          </div>
          {account.isPrimary && <span className="shrink-0 rounded-full bg-success-surface px-2 py-1 text-[10px] font-semibold text-success">Primary</span>}
        </div>
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground">Demo balance · not bank confirmed</p>
          <p className="mt-1 text-3xl font-bold tabular-nums">{formatINR(account.balance)}</p>
        </div>
        <Link to="/manage-accounts" className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" style={{ borderRadius: `${config.layout.buttonRadius}px` }}>Manage accounts</Link>
      </section>
      <section className="rounded-md border border-border bg-card" style={{ borderRadius: `${config.layout.cardRadius}px` }}>
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="font-semibold">Recent activity</h2>
          <Link to="/history" className="text-xs font-semibold text-primary">View all</Link>
        </div>
        {recent.length ? <ul className="divide-y divide-border">{recent.map((txn) => <li key={txn.id}><PhonePeBalanceTransaction txn={txn} /></li>)}</ul> : <p className="px-4 py-8 text-center text-sm text-muted-foreground">No saved transactions yet.</p>}
      </section>
      <Link to="/statement" className="flex min-h-12 items-center justify-center rounded-full border border-border bg-card px-4 py-3 text-sm font-semibold" style={{ borderRadius: `${config.layout.buttonRadius}px` }}>Open account statement</Link>
    </main>
  </Frame>;
}

function PhonePeBalanceTransaction({ txn }: { txn: Transaction }) {
  const bank = useBankRecord(txn.bankId);
  const meta = statusMeta(txn.status);
  const date = new Date(txn.createdAt);
  return <Link to="/history/$txnId" params={{ txnId: txn.id }} className="flex min-w-0 items-center gap-3 px-4 py-3">
    <BankLogo bank={bank} size="sm" />
    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{txn.beneficiaryName}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {meta.label} · demo</span></span>
    <span className="shrink-0 text-right text-sm font-semibold tabular-nums">{txn.type === "received" ? "+" : "−"}{formatINR(txn.amount)}</span>
  </Link>;
}

type PhonePeTransactionViewProps = { txn: Transaction; settings: AppSettings; mode: "details" | "success"; extraSlot?: ReactNode; previewMode?: boolean };
type PhonePeTransactionScreenProps = { txn: Transaction; settings: AppSettings; extraSlot?: ReactNode; previewMode: boolean };

export function PhonePeTransactionView(props: PhonePeTransactionViewProps) {
  const screenProps: PhonePeTransactionScreenProps = {
    txn: props.txn,
    settings: props.settings,
    previewMode: props.previewMode ?? false,
    ...(props.extraSlot !== undefined ? { extraSlot: props.extraSlot } : {}),
  };
  return props.mode === "details" ? <PhonePeTransactionDetailsView {...screenProps} /> : <PhonePeSuccessTransactionView {...screenProps} />;
}

function PhonePeSuccessTransactionView({ txn, settings, extraSlot, previewMode }: PhonePeTransactionScreenProps) {
  const config = settings.phonePeConfig;
  const mode = "success";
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
  return <Frame settings={settings} previewMode={previewMode} editorScreen={editorScreen}>
    {mode === "success" && config.sections.success && <PhonePeEditorLayer id="success.brand" screen="success"><PhonePeBranding settings={settings} screen="success" /></PhonePeEditorLayer>}
    {mode === "success" && config.sections.success && <PhonePeEditorLayer id="success.banner" screen="success"><div className="px-5 py-4 text-primary-foreground" style={{ backgroundColor: settings.branding.headerBackground || (successful ? config.receipt.headerColor : txn.status === "failed" ? config.colors.error : config.colors.primary) }}>{config.receipt.showSuccessIcon && <PhonePeEditorLayer id="success.icon" screen="success"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-foreground" style={{ color: successful ? config.receipt.successIconColor : config.colors.error }}><StatusIcon className="h-8 w-8" /></div></PhonePeEditorLayer>}<PhonePeEditorLayer id="success.status" screen="success"><h1 className="mt-3 text-center text-xl font-bold">{successful ? "Payment Successful" : status.label}</h1></PhonePeEditorLayer><PhonePeEditorLayer id="success.dateTime" screen="success"><p className="mt-1 text-center text-sm">{time}</p></PhonePeEditorLayer><p className="mt-1 text-center text-[10px]">{statusUi(txn.status).message}</p><p className="mt-1 break-all text-center text-[9px]">App reference · {txn.txnId}</p><p className="mt-1 text-center text-[10px] font-semibold">SIMULATED · NOT BANK CONFIRMED</p></div></PhonePeEditorLayer>}
    {!config.sections.success && <PhonePeEditorLayer id="details.header" screen="details"><header className="flex min-h-24 flex-col gap-1 px-4 py-3 text-primary-foreground" style={{ backgroundColor: settings.branding.headerBackground || (successful ? config.receipt.headerColor : txn.status === "failed" ? config.colors.error : config.colors.primary) }}><div className="flex min-w-0 items-center gap-3"><PhonePeEditorLayer id="details.back" screen="details"><Link to="/history" aria-label="Back to history" className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-primary-foreground/10"><ArrowLeft className="h-6 w-6" /></Link></PhonePeEditorLayer><PhonePeBranding settings={settings} screen="details" className="min-w-0 flex-1" foregroundColor="var(--primary-foreground)" /></div><div className="pl-[3.25rem]"><PhonePeEditorLayer id="details.status" screen="details"><h1 className="text-xl font-bold">{successful ? "Transaction Successful" : status.label}</h1></PhonePeEditorLayer><PhonePeEditorLayer id="details.dateTime" screen="details"><p className="mt-1 text-sm opacity-90">{time}</p></PhonePeEditorLayer><p className="mt-1 text-[10px] opacity-90">{statusUi(txn.status).message}</p><PhonePeEditorLayer id="details.header.disclosure" screen="details"><p className="mt-1 text-[10px] font-semibold">SIMULATED · NOT BANK CONFIRMED</p></PhonePeEditorLayer></div></header></PhonePeEditorLayer>}
    <main className="min-h-screen space-y-3 px-2 pb-8 pt-3" style={{ backgroundColor: config.receipt.pageBackground }}>
      <section className="rounded-[var(--pe-radius)] border border-border bg-card p-5" style={{ backgroundColor: config.receipt.backgroundColor, fontSize: `${config.typography.fontSize * config.receipt.fontSizeScale}px` }}>
        <PhonePeEditorLayer id={`${editorScreen}.recipient`} screen={editorScreen}>{config.receipt.showRecipient && <><PhonePeEditorLayer id={`${editorScreen}.recipient.heading`} screen={editorScreen}><h2 className="text-xl font-bold">{txn.type === "received" ? "Received from" : "Paid to"}</h2></PhonePeEditorLayer><div className={`mt-6 grid ${config.receipt.showLogo ? "grid-cols-[3rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"} items-start gap-4`}>{config.receipt.showLogo && <PhonePeEditorLayer id={`${editorScreen}.recipient.logo`} screen={editorScreen}><BankLogo bank={receiverBank} size="md" /></PhonePeEditorLayer>}<div className="min-w-0"><PhonePeEditorLayer id={`${editorScreen}.recipient.name`} screen={editorScreen}><p className="break-words text-lg font-medium">{txn.beneficiaryName}</p></PhonePeEditorLayer>{maskedRecipient && <PhonePeEditorLayer id={`${editorScreen}.recipient.account`} screen={editorScreen}><p className="mt-1 break-all text-base text-muted-foreground">{txn.upiId ? `UPI ID: ${txn.upiId}` : maskedRecipient}</p></PhonePeEditorLayer>}<PhonePeEditorLayer id={`${editorScreen}.recipient.bank`} screen={editorScreen}><p className="mt-1 break-words text-base text-muted-foreground">{receiverBank?.name ?? txn.bankName ?? "Bank details unavailable"}</p></PhonePeEditorLayer></div><PhonePeEditorLayer id={`${editorScreen}.recipient.amount`} screen={editorScreen}><p className="shrink-0 text-right text-xl font-bold tabular-nums">{formatINR(txn.amount)}</p></PhonePeEditorLayer></div></>}</PhonePeEditorLayer>
        <PhonePeEditorLayer id={`${editorScreen}.account`} screen={editorScreen}>{config.receipt.showBankingInfo && txn.accountNumber && <div className="mt-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.5fr)] gap-3 border-y border-border py-4 text-base"><PhonePeEditorLayer id={`${editorScreen}.account.holderLabel`} screen={editorScreen}><span className="text-muted-foreground">{config.receipt.labels.bankingName}</span></PhonePeEditorLayer><span className="text-muted-foreground">:</span><span className="min-w-0"><PhonePeEditorLayer id={`${editorScreen}.account.holder`} screen={editorScreen}><span className="block break-words">{txn.beneficiaryName}</span></PhonePeEditorLayer><PhonePeEditorLayer id={`${editorScreen}.account.numberLabel`} screen={editorScreen}><span className="mt-1 block break-all text-muted-foreground">{config.receipt.labels.bankAccount}</span></PhonePeEditorLayer><PhonePeEditorLayer id={`${editorScreen}.account.number`} screen={editorScreen}><span className="block break-all text-muted-foreground">{maskPhonePeAccount(txn.accountNumber)}</span></PhonePeEditorLayer><PhonePeEditorLayer id={`${editorScreen}.account.verification`} screen={editorScreen}><span className="mt-1 block text-xs font-medium text-muted-foreground">{config.receipt.labels.verification}</span></PhonePeEditorLayer></span></div>}</PhonePeEditorLayer>
      <PhonePeEditorLayer id={`${editorScreen}.transfer`} screen={editorScreen}>{config.sections.details && (config.receipt.showTransaction || config.receipt.showSource || config.receipt.showDateTime || config.receipt.showPaymentMethod || config.receipt.showStatus) && <><Button type="button" variant="ghost" onClick={() => setTransferOpen((open) => !open)} aria-expanded={transferOpen} className="mt-2 h-auto w-full justify-between px-0 py-5 text-left text-base font-medium"><span className="inline-flex items-center gap-3"><PhonePeEditorLayer id={`${editorScreen}.transfer.icon`} screen={editorScreen}><ReceiptText className="h-6 w-6" /></PhonePeEditorLayer><PhonePeEditorLayer id={`${editorScreen}.transfer.heading`} screen={editorScreen}><span>{config.receipt.labels.transferDetails}</span></PhonePeEditorLayer></span><ChevronDown className={`h-5 w-5 transition-transform ${transferOpen ? "rotate-180" : ""}`} /></Button>{transferOpen && <div className="space-y-5 border-t border-border pt-4">{config.receipt.showTransaction && txn.txnId && <CopyRow label={applicationReferenceLabel(config)} value={txn.txnId} onCopy={() => void copy("Application transaction reference", txn.txnId)} idPrefix={`${editorScreen}.transaction`} screen={editorScreen} />}{config.receipt.showSource && <div><PhonePeEditorLayer id={`${editorScreen}.source.label`} screen={editorScreen}><p className="text-sm text-muted-foreground">{txn.type === "received" ? "Received through" : config.receipt.labels.debitedFrom}</p></PhonePeEditorLayer><div className={`mt-3 grid ${config.receipt.showLogo ? "grid-cols-[3rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"} items-center gap-3`}>{config.receipt.showLogo && <PhonePeEditorLayer id={`${editorScreen}.source.logo`} screen={editorScreen}><BankLogo bank={senderBank} size="md" /></PhonePeEditorLayer>}<div className="min-w-0"><PhonePeEditorLayer id={`${editorScreen}.source.bank`} screen={editorScreen}><p className="text-base font-semibold">{senderBank?.name ?? txn.fromBankName ?? "Source bank unavailable"}</p></PhonePeEditorLayer><PhonePeEditorLayer id={`${editorScreen}.source.account`} screen={editorScreen}><p className="break-all text-sm text-muted-foreground">{maskedSource || "Account number unavailable"}</p></PhonePeEditorLayer></div><PhonePeEditorLayer id={`${editorScreen}.source.amount`} screen={editorScreen}><p className="shrink-0 text-base font-semibold tabular-nums">{formatINR(txn.amount)}</p></PhonePeEditorLayer></div></div>}{config.receipt.showTransaction && txn.utr && <CopyRow label={config.receipt.labels.reference} value={txn.utr} onCopy={() => void copy("Reference number", txn.utr)} idPrefix={`${editorScreen}.reference`} screen={editorScreen} />}{config.receipt.showDateTime && <DetailRow label={config.receipt.labels.dateTime} value={time} idPrefix={`${editorScreen}.dateTime`} screen={editorScreen} />}{config.receipt.showPaymentMethod && <DetailRow label={config.receipt.labels.paymentMethod} value={`${paymentMethodLabel(txn.paymentMethod, txn.upiId)} · simulated`} idPrefix={`${editorScreen}.paymentMethod`} screen={editorScreen} />}{config.receipt.showStatus && <DetailRow label={config.receipt.labels.status} value={`${status.label} · simulated`} idPrefix={`${editorScreen}.statusRow`} screen={editorScreen} />}</div>}</>}</PhonePeEditorLayer>
        <PhonePeEditorLayer id={`${editorScreen}.actions`} screen={editorScreen}><div className="mt-5 grid grid-cols-4 gap-2 border-t border-border pt-5">{config.receipt.actionsVisible.sendAgain && <ActionButton label={config.receipt.labels.sendAgain} icon={<ArrowRight />} idPrefix={`${editorScreen}.action.sendAgain`} screen={editorScreen} onClick={payAgain} />}{config.receipt.actionsVisible.viewHistory && <ActionButton label={config.receipt.labels.viewHistory} icon={<Clock3 />} idPrefix={`${editorScreen}.action.history`} screen={editorScreen} to="/history" />}{config.receipt.actionsVisible.splitExpense && <ActionButton label={config.receipt.labels.splitExpense} icon={<Wallet />} idPrefix={`${editorScreen}.action.split`} screen={editorScreen} onClick={() => { if (!previewMode) toast.info("Split Expense is a demo-only preview."); }} />}{config.receipt.actionsVisible.shareReceipt && <ActionButton label={config.receipt.labels.shareReceipt} icon={<Share2 />} idPrefix={`${editorScreen}.action.share`} screen={editorScreen} onClick={share} />}</div></PhonePeEditorLayer>
      </section>
      {extraSlot && <section className="rounded-[var(--pe-radius)] border border-border bg-card p-4">{extraSlot}</section>}
      {mode === "success" && config.sections.success && config.receipt.showPromo && config.sections.receipt && <PromoStrip config={config} />}
      {config.receipt.showSupport && <PhonePeEditorLayer id={`${editorScreen}.support`} screen={editorScreen}><Link to="/alerts" aria-label={config.copy.supportTitle} className="flex items-center gap-4 rounded-[var(--pe-radius)] border border-border bg-card px-5 py-5 text-base"><HelpCircle className="h-7 w-7 shrink-0" /><span className="min-w-0"><PhonePeEditorLayer id={`${editorScreen}.support.title`} screen={editorScreen}><span className="block font-medium">{config.copy.supportTitle}</span></PhonePeEditorLayer><PhonePeEditorLayer id={`${editorScreen}.support.description`} screen={editorScreen}><span className="mt-1 block text-sm text-muted-foreground">{config.copy.supportDescription}</span></PhonePeEditorLayer></span><ChevronRight className="ml-auto h-5 w-5 shrink-0" /></Link></PhonePeEditorLayer>}
      {config.receipt.showSecurityPromo && <PhonePeEditorLayer id={`${editorScreen}.security`} screen={editorScreen}><section className="grid grid-cols-[minmax(0,1fr)_4.5rem] items-center gap-3 rounded-[var(--pe-radius)] border border-border bg-card p-5"><div className="min-w-0"><PhonePeEditorLayer id={`${editorScreen}.security.title`} screen={editorScreen}><h2 className="text-base font-bold">{config.copy.securityTitle}</h2></PhonePeEditorLayer><PhonePeEditorLayer id={`${editorScreen}.security.description`} screen={editorScreen}><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{config.copy.securityDescription}</p></PhonePeEditorLayer><Link to="/alerts" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary"><PhonePeEditorLayer id={`${editorScreen}.security.action`} screen={editorScreen}>{config.copy.securityAction}</PhonePeEditorLayer><ChevronRight className="h-4 w-4" /></Link></div><span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary"><Fingerprint className="h-10 w-10" /></span></section></PhonePeEditorLayer>}
      <PhonePeEditorLayer id={`${editorScreen}.disclosure`} screen={editorScreen}><div className="mx-auto max-w-sm px-6 py-2 text-center text-xs leading-relaxed text-muted-foreground"><PhonePePoweredByBrand settings={settings} id={`${editorScreen}.disclosure.brand`} screen={editorScreen} /><PhonePeEditorLayer id={`${editorScreen}.disclosure.simulation`} screen={editorScreen}><span className="mt-2 block font-bold">SIMULATED TRANSACTION · NOT BANK CONFIRMED</span></PhonePeEditorLayer>{config.receipt.footer && <PhonePeEditorLayer id={`${editorScreen}.disclosure.footer`} screen={editorScreen}><span className="mt-1 block">{config.receipt.footer}</span></PhonePeEditorLayer>}</div></PhonePeEditorLayer>
      {mode === "success" && <div className="px-5 pb-5"><PhonePeEditorLayer id="success.done" screen="success"><Button type="button" variant="outline" onClick={() => { if (!previewMode) nav({ to: "/" }); }} className="w-full"><PhonePeEditorLayer id="success.done.label" screen="success"><span>Done</span></PhonePeEditorLayer></Button></PhonePeEditorLayer></div>}
    </main>
  </Frame>;
}

function PhonePeTransactionDetailsView({ txn, settings, extraSlot, previewMode }: PhonePeTransactionScreenProps) {
  const config = settings.phonePeConfig;
  const nav = useNavigate();
  const [transferOpen, setTransferOpen] = useState(true);
  const [splitOpen, setSplitOpen] = useState(false);
  const [splitCount, setSplitCount] = useState("2");
  const receiverFallback = getBankByName(txn.bankName);
  const receiverById = useBankRecord(txn.bankId);
  const receiverByName = useBankRecord(receiverFallback?.id);
  const receiverBank = receiverById ?? receiverByName ?? receiverFallback;
  const senderFallback = getBankByName(txn.fromBankName);
  const senderById = useBankRecord(txn.fromBankId);
  const senderByName = useBankRecord(senderFallback?.id);
  const senderBank = senderById ?? senderByName ?? senderFallback;
  const status = statusMeta(txn.status);
  const time = `${new Date(txn.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })} on ${new Date(txn.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`;
  const statusTitle = txn.status === "success" ? "Transaction Successful" : txn.status === "incomplete" ? "Incomplete Transaction" : `Transaction ${status.label}`;
  const split = calculateEqualSplit(txn.amount, Number(splitCount));
  const headerBackground = txn.status === "success" ? config.receipt.headerColor : txn.status === "failed" ? config.colors.error : "var(--warning)";
  const headerColor = txn.status === "pending" || txn.status === "processing" || txn.status === "incomplete" ? "var(--foreground)" : "var(--primary-foreground)";
  const maskedRecipient = txn.accountNumber ? maskPhonePeAccount(txn.accountNumber) : maskUpiId(txn.upiId);
  const maskedSource = maskPhonePeAccount(txn.fromAccountMasked);
  const payAgain = () => {
    if (previewMode) return;
    setDraft(buildDraftFrom({ recipientName: txn.beneficiaryName, accountNumber: txn.accountNumber, upiId: txn.upiId, bankId: txn.bankId, bankName: txn.bankName }));
    nav({ to: "/pay/amount" });
  };
  const copy = async (label: string, value: string) => {
    if (previewMode) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label}`);
    }
  };
  const share = () => { if (!previewMode) void shareReceiptPdf(txn, settings).catch(() => toast.error("Could not create receipt PDF")); };

  return <Frame settings={settings} previewMode={previewMode} editorScreen="details">
    <PhonePeEditorLayer id="details.header" screen="details"><header className="flex min-h-24 items-center justify-between gap-3 px-4 py-4" style={{ backgroundColor: headerBackground, color: headerColor }}>
      <div className="flex min-w-0 items-center gap-3">
        <PhonePeEditorLayer id="details.back" screen="details"><Link to="/history" aria-label="Back to history" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-primary-foreground/10"><PhonePeEditorLayer id="details.back.icon" screen="details"><ArrowLeft className="h-6 w-6" /></PhonePeEditorLayer></Link></PhonePeEditorLayer>
        <div className="min-w-0 flex-1">
          <PhonePeEditorLayer id="details.status" screen="details"><h1 className="text-xl font-bold leading-tight">{statusTitle}</h1></PhonePeEditorLayer>
          <PhonePeEditorLayer id="details.dateTime" screen="details"><p className="mt-0.5 text-sm leading-5 opacity-90">{time}</p></PhonePeEditorLayer>
        </div>
      </div>
      <PhonePeEditorLayer id="details.location.icon" screen="details"><span role="img" aria-label="No transaction location recorded" title="No transaction location recorded" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-foreground/10 text-primary-foreground"><MapPin className="h-5 w-5" aria-hidden="true" /></span></PhonePeEditorLayer>
    </header></PhonePeEditorLayer>
    <main className="space-y-3 px-4 pb-28 pt-2" style={{ backgroundColor: config.receipt.pageBackground }}>
      <PhonePeEditorLayer id="details.card" screen="details"><section className="rounded-[var(--pe-radius)] border border-border bg-card p-4 shadow-card sm:p-5" style={{ backgroundColor: config.receipt.backgroundColor, fontSize: `${config.typography.fontSize * config.receipt.fontSizeScale}px` }}>
        <PhonePeEditorLayer id="details.recipient" screen="details">{config.receipt.showRecipient && <>
          <PhonePeEditorLayer id="details.recipient.heading" screen="details"><h2 className="text-base font-bold">{txn.type === "received" ? "Received from" : "Paid to"}</h2></PhonePeEditorLayer>
          <div className={`mt-4 grid ${config.receipt.showLogo ? "grid-cols-[2.5rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"} items-start gap-2 sm:gap-3`}>
            {config.receipt.showLogo && <PhonePeEditorLayer id="details.recipient.logo" screen="details"><BankLogo bank={receiverBank} size="md" className="!rounded-full" /></PhonePeEditorLayer>}
            <div className="min-w-0">
              <PhonePeEditorLayer id="details.recipient.name" screen="details"><p className="truncate text-sm font-medium sm:text-base">{txn.beneficiaryName}</p></PhonePeEditorLayer>
              {maskedRecipient && <PhonePeEditorLayer id="details.recipient.account" screen="details"><p className="mt-1 truncate text-[13px] text-muted-foreground">{txn.accountNumber ? maskedRecipient : `UPI ID · ${maskedRecipient}`}</p></PhonePeEditorLayer>}
              <PhonePeEditorLayer id="details.recipient.bank" screen="details"><p className="mt-1 truncate text-[13px] text-muted-foreground">{receiverBank?.name ?? txn.bankName ?? "Bank details unavailable"}</p></PhonePeEditorLayer>
            </div>
            <PhonePeEditorLayer id="details.recipient.amount" screen="details"><p className="shrink-0 whitespace-nowrap text-right text-base font-bold tabular-nums sm:text-lg">{txn.type === "received" ? "+" : ""}{formatINR(txn.amount)}</p></PhonePeEditorLayer>
          </div>
        </>}</PhonePeEditorLayer>
        <PhonePeEditorLayer id="details.account" screen="details">{config.receipt.showBankingInfo && (txn.accountNumber || txn.upiId) && <div className="mt-4 grid grid-cols-[minmax(5.25rem,0.8fr)_auto_minmax(0,1.2fr)] items-start gap-x-2 border-y border-border py-3 text-[11px] text-foreground sm:text-xs">
          <PhonePeEditorLayer id="details.account.holderLabel" screen="details"><span className="whitespace-nowrap">{config.receipt.labels.bankingName}</span></PhonePeEditorLayer>
          <PhonePeEditorLayer id="details.account.holderColon" screen="details"><span className="whitespace-nowrap">:</span></PhonePeEditorLayer>
          <PhonePeEditorLayer id="details.account.holder" screen="details"><span className="min-w-0 truncate whitespace-nowrap font-medium text-foreground">{txn.accountNumber ? `${config.receipt.labels.bankAccount} ${maskedRecipient}` : `UPI ID ${maskedRecipient}`}</span></PhonePeEditorLayer>
        </div>}</PhonePeEditorLayer>
        <PhonePeEditorLayer id="details.transfer" screen="details">{config.sections.details && (config.receipt.showTransaction || config.receipt.showSource) && <>
          <Button type="button" variant="ghost" onClick={() => setTransferOpen((open) => !open)} aria-expanded={transferOpen} aria-controls="phonepe-transfer-details" className="mt-1 h-auto w-full justify-between px-0 py-4 text-left text-base font-medium">
            <div className="inline-flex items-center gap-3"><PhonePeEditorLayer id="details.transfer.icon" screen="details"><ReceiptText className="h-5 w-5" /></PhonePeEditorLayer><PhonePeEditorLayer id="details.transfer.heading" screen="details"><span>{config.receipt.labels.transferDetails}</span></PhonePeEditorLayer></div>
            <PhonePeEditorLayer id="details.transfer.chevron" screen="details"><ChevronDown className={`h-5 w-5 transition-transform ${transferOpen ? "rotate-180" : ""}`} /></PhonePeEditorLayer>
          </Button>
          {transferOpen && <div id="phonepe-transfer-details" className="space-y-4 border-t border-border pt-4">
            {config.receipt.showTransaction && txn.txnId && <div className="space-y-1">
              <PhonePeEditorLayer id="details.transaction.label" screen="details"><p className="text-sm text-muted-foreground">{applicationReferenceLabel(config)}</p></PhonePeEditorLayer>
              <CopyRow label={applicationReferenceLabel(config)} value={txn.txnId} onCopy={() => void copy("Application transaction reference", txn.txnId)} idPrefix="details.transaction" screen="details" />
            </div>}
            {config.receipt.showSource && <div>
              <PhonePeEditorLayer id="details.source.label" screen="details"><p className="text-sm text-muted-foreground">{txn.type === "received" ? "Received through" : config.receipt.labels.debitedFrom}</p></PhonePeEditorLayer>
              <div className={`mt-2 grid ${config.receipt.showLogo ? "grid-cols-[2.5rem_minmax(0,1fr)_auto]" : "grid-cols-[minmax(0,1fr)_auto]"} items-center gap-3`}>
                {config.receipt.showLogo && <PhonePeEditorLayer id="details.source.logo" screen="details"><BankLogo bank={senderBank} size="md" className="!rounded-full" /></PhonePeEditorLayer>}
                <div className="min-w-0"><PhonePeEditorLayer id="details.source.bank" screen="details"><p className="truncate text-sm font-medium">{senderBank?.name ?? txn.fromBankName ?? "Source bank unavailable"}</p></PhonePeEditorLayer><PhonePeEditorLayer id="details.source.account" screen="details"><p className="truncate text-xs text-muted-foreground">{maskedSource || "Account number unavailable"}</p></PhonePeEditorLayer></div>
                <PhonePeEditorLayer id="details.source.amount" screen="details"><p className="shrink-0 text-right text-sm font-semibold tabular-nums">{formatINR(txn.amount)}</p></PhonePeEditorLayer>
              </div>
              {config.receipt.showTransaction && txn.utr && <div className="mt-1"><CopyRow label="UTR:" value={txn.utr} onCopy={() => void copy("Test reference ID", txn.utr)} idPrefix="details.reference" screen="details" inlineLabel copyButtonLabel="Copy test reference ID" /></div>}
            </div>}
            {!config.receipt.showSource && config.receipt.showTransaction && txn.utr && <CopyRow label="UTR:" value={txn.utr} onCopy={() => void copy("Test reference ID", txn.utr)} idPrefix="details.reference" screen="details" inlineLabel copyButtonLabel="Copy test reference ID" />}
          </div>}
        </>}</PhonePeEditorLayer>
        <PhonePeEditorLayer id="details.actions" screen="details"><div className="mt-4 grid grid-cols-4 gap-2 border-t border-border pt-4">
          {config.receipt.actionsVisible.sendAgain && <ActionButton label={config.receipt.labels.sendAgain} icon={<ArrowRight />} idPrefix="details.action.sendAgain" screen="details" onClick={payAgain} />}
          {config.receipt.actionsVisible.viewHistory && <ActionButton label={config.receipt.labels.viewHistory} icon={<Clock3 />} idPrefix="details.action.history" screen="details" to="/history" />}
          {config.receipt.actionsVisible.splitExpense && <ActionButton label={config.receipt.labels.splitExpense} icon={<Wallet />} idPrefix="details.action.split" screen="details" onClick={() => setSplitOpen(true)} />}
          {config.receipt.actionsVisible.shareReceipt && <ActionButton label={config.receipt.labels.shareReceipt} icon={<Share2 />} idPrefix="details.action.share" screen="details" onClick={share} />}
        </div></PhonePeEditorLayer>
      </section></PhonePeEditorLayer>
      {splitOpen && <PhonePeEditorLayer id="details.splitCalculator" screen="details"><section aria-label="Equal split calculator" className="rounded-2xl border border-border bg-card p-4 shadow-card">
        <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-base font-bold">Equal split estimate</h2><p className="mt-1 text-xs text-muted-foreground">Total test amount · {formatINR(txn.amount)}</p></div><Button type="button" variant="ghost" size="sm" onClick={() => setSplitOpen(false)}>Close</Button></div>
        <PhonePeEditorLayer id="details.splitCalculator.people" screen="details"><label className="mt-4 block text-sm font-medium" htmlFor="phonepe-split-count">Number of people</label></PhonePeEditorLayer>
        <input id="phonepe-split-count" aria-label="Number of people" type="number" min={2} max={100} step={1} value={splitCount} onChange={(event) => setSplitCount(event.currentTarget.value)} className="mt-2 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm" />
        {split ? <PhonePeEditorLayer id="details.splitCalculator.summary" screen="details"><p className="mt-3 text-sm font-semibold">{split.adjustedPeople === 0 ? `Each person pays ${formatINR(split.baseShare)}.` : `${split.people - split.adjustedPeople} people pay ${formatINR(split.baseShare)}; ${split.adjustedPeople} ${split.adjustedPeople === 1 ? "person pays" : "people pay"} ${formatINR(split.adjustedShare)} to account for paise rounding.`}</p></PhonePeEditorLayer> : <p role="alert" className="mt-3 text-sm text-destructive">Enter a whole number from 2 to 100.</p>}
        <PhonePeEditorLayer id="details.splitCalculator.disclosure" screen="details"><p className="mt-2 text-xs leading-relaxed text-muted-foreground">Estimate only. No payment request or transfer is created.</p></PhonePeEditorLayer>
      </section></PhonePeEditorLayer>}
      {extraSlot && <section className="rounded-[var(--pe-radius)] border border-border bg-card p-4">{extraSlot}</section>}
      {config.receipt.showSupport && <PhonePeEditorLayer id="details.support" screen="details"><Link to="/alerts" aria-label={config.copy.supportTitle} className="flex min-h-[4.5rem] min-w-0 items-center gap-4 rounded-[var(--pe-radius)] border border-border bg-card px-4 py-4 text-sm shadow-card">
        <PhonePeEditorLayer id="details.support.icon" screen="details"><HelpCircle className="h-6 w-6 shrink-0" /></PhonePeEditorLayer>
        <div className="min-w-0 flex-1"><PhonePeEditorLayer id="details.support.title" screen="details"><span className="block truncate font-medium">{config.copy.supportTitle}</span></PhonePeEditorLayer></div>
        <PhonePeEditorLayer id="details.support.arrow" screen="details"><ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" /></PhonePeEditorLayer>
      </Link></PhonePeEditorLayer>}
      <PhonePeEditorLayer id="details.disclosure" screen="details"><div className="mx-auto max-w-sm px-6 py-3 text-center text-xs leading-relaxed text-muted-foreground"><PhonePePoweredByBrand settings={settings} id="details.disclosure.brand" screen="details" /><PhonePeEditorLayer id="details.disclosure.simulation" screen="details"><span className="block font-bold">SIMULATED TRANSACTION · NOT BANK CONFIRMED</span></PhonePeEditorLayer></div></PhonePeEditorLayer>
    </main>
  </Frame>;
}

export function PhonePeFailureResult({ txn, settings, previewMode = false }: { txn: Transaction; settings: AppSettings; previewMode?: boolean }) {
  if (shouldUsePhonePeFailedReceipt(txn.status)) {
    return <PhonePeFailedReceipt txn={txn} settings={settings} previewMode={previewMode} />;
  }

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

function PhonePeFailedReceipt({ txn, settings, previewMode }: PhonePeTransactionScreenProps) {
  const config = settings.phonePeConfig;
  const nav = useNavigate();
  const [transferOpen, setTransferOpen] = useState(true);
  const receiverFallback = getBankByName(txn.bankName);
  const receiverById = useBankRecord(txn.bankId);
  const receiverByName = useBankRecord(receiverFallback?.id);
  const receiverBank = receiverById ?? receiverByName ?? receiverFallback;
  const senderFallback = getBankByName(txn.fromBankName);
  const senderById = useBankRecord(txn.fromBankId);
  const senderByName = useBankRecord(senderFallback?.id);
  const senderBank = senderById ?? senderByName ?? senderFallback;
  const date = new Date(txn.createdAt);
  const dateTime = `${date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })} on ${date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`;
  const recipientAccount = txn.accountNumber ? maskPhonePeAccount(txn.accountNumber) : maskUpiId(txn.upiId);
  const sourceAccount = maskPhonePeAccount(txn.fromAccountMasked);
  const failureReason = txn.note?.trim();

  const retry = () => {
    if (previewMode) return;
    setDraft(buildDraftFrom({
      recipientName: txn.beneficiaryName,
      ...(txn.accountNumber ? { accountNumber: txn.accountNumber } : {}),
      ...(txn.upiId ? { upiId: txn.upiId } : {}),
      bankId: txn.bankId,
      bankName: txn.bankName,
      amount: txn.amount,
      ...(txn.note !== undefined ? { note: txn.note } : {}),
    }));
    nav({ to: "/pay/amount" });
  };

  const copy = async (label: string, value: string) => {
    if (previewMode) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label}`);
    }
  };

  return <Frame settings={settings} previewMode={previewMode} editorScreen="details">
    <header className="flex min-h-32 items-center gap-3 px-4 py-5 text-primary-foreground" style={{ backgroundColor: config.colors.error }}>
      <Link to="/history" aria-label="Back to History" className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-primary-foreground/10">
        <ArrowLeft className="h-6 w-6" aria-hidden="true" />
      </Link>
      <div className="min-w-0">
        <h1 className="text-xl font-bold leading-tight">Transaction Failed</h1>
        <p className="mt-1 text-sm leading-5 opacity-90">{dateTime}</p>
      </div>
    </header>

    <main className="space-y-3 px-3 pb-8 pt-3" style={{ backgroundColor: config.receipt.pageBackground }}>
      <section aria-label="Failure message" className="rounded-2xl border border-border/60 bg-card p-4 shadow-card sm:p-5">
        <p className="text-sm leading-relaxed">
          {failureReason
            ? `Your payment could not be completed. ${failureReason}`
            : "Your payment failed due to a technical issue. Please try again after some time, or use another available payment method."}
        </p>
      </section>

      <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-card sm:p-5">
        <h2 className="text-base font-bold">Payment to</h2>
        <div className="mt-4 grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-start gap-3">
          <BankLogo bank={receiverBank} size="md" className="!rounded-full" />
          <div className="min-w-0">
            <p className="break-words text-sm font-medium sm:text-base">{txn.beneficiaryName}</p>
            {recipientAccount && <p className="mt-1 break-all text-sm text-muted-foreground">{txn.accountNumber ? recipientAccount : `UPI ID · ${recipientAccount}`}</p>}
            <p className="mt-1 break-words text-sm text-muted-foreground">{receiverBank?.name ?? txn.bankName ?? "Bank details unavailable"}</p>
          </div>
          <p className="whitespace-nowrap text-right text-base font-bold tabular-nums">{formatINR(txn.amount)}</p>
        </div>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-2 border-y border-border py-3 text-sm">
          <span className="text-muted-foreground">Banking Name</span>
          <span className="text-muted-foreground">:</span>
          <span className="font-medium">Not Received</span>
        </div>

        <div className="mt-1">
          <Button type="button" variant="ghost" onClick={() => setTransferOpen((open) => !open)} aria-expanded={transferOpen} aria-controls="phonepe-failed-transfer-details" className="h-auto w-full justify-between px-0 py-4 text-left text-base font-medium">
            <span className="inline-flex items-center gap-3"><ReceiptText className="h-5 w-5" aria-hidden="true" />Transfer Details</span>
            <ChevronDown className={`h-5 w-5 transition-transform ${transferOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </Button>

          {transferOpen && <div id="phonepe-failed-transfer-details" className="space-y-4 border-t border-border pt-4">
            <div>
              <p className="mb-1 text-sm text-muted-foreground">Application Transaction ID</p>
              {txn.txnId
                ? <CopyRow label="Application Transaction ID" value={txn.txnId} onCopy={() => void copy("Application Transaction ID", txn.txnId)} idPrefix="failed.transaction" screen="details" />
                : <p className="text-sm text-muted-foreground">Not available</p>}
            </div>

            <div>
              <p className="text-sm text-muted-foreground">Debited From</p>
              <div className="mt-2 grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3">
                <BankLogo bank={senderBank} size="md" className="!rounded-full" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{senderBank?.name ?? txn.fromBankName ?? "Source bank unavailable"}</p>
                  <p className="break-all text-sm text-muted-foreground">{sourceAccount || "Account number unavailable"}</p>
                </div>
                <p className="whitespace-nowrap text-right text-sm font-semibold tabular-nums">{formatINR(txn.amount)}</p>
              </div>
            </div>

            <div>
              <p className="mb-1 text-sm text-muted-foreground">Simulated test reference</p>
              {txn.utr.trim()
                ? <CopyRow label="Simulated test reference" value={txn.utr} onCopy={() => void copy("Simulated test reference", txn.utr)} idPrefix="failed.reference" screen="details" copyButtonLabel="Copy simulated test reference" />
                : <p className="text-sm text-muted-foreground">No test reference recorded</p>}
            </div>
          </div>}

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-5">
            <ActionButton label="Try Again" icon={<RefreshCw className="h-5 w-5" />} idPrefix="failed.action.retry" screen="details" onClick={retry} />
            <ActionButton label="View History" icon={<Clock3 className="h-5 w-5" />} idPrefix="failed.action.history" screen="details" to="/history" />
          </div>
        </div>
      </section>

      <Link to="/alerts" aria-label="Contact Support" className="flex min-h-20 items-center gap-4 rounded-2xl border border-border/60 bg-card px-4 py-4 shadow-card sm:px-5">
        <HelpCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 text-sm font-medium">Contact Support</span>
        <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
      </Link>

      <div className="mx-auto max-w-sm px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground">
        <PhonePePoweredByBrand settings={settings} id="details.disclosure.brand" screen="details" />
        <p className="mt-2 font-bold">TEST TRANSACTION — NOT BANK CONFIRMED</p>
      </div>
    </main>
  </Frame>;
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
  return <Frame settings={settings} previewMode={previewMode} editorScreen="receipt"><div className="min-h-screen p-3" style={{ backgroundColor: config.receipt.headerColor }}>
    <PhonePeEditorLayer id="receipt.card"><article className="mx-auto flex w-full max-w-[340px] flex-col overflow-hidden border border-border shadow-card" style={{ aspectRatio: `${config.receipt.width} / ${config.receipt.height}`, borderRadius: `${config.layout.cardRadius}px`, backgroundColor: config.receipt.backgroundColor, color: config.colors.text, fontSize: `${config.typography.fontSize * config.receipt.fontSizeScale}px` }}>
      <PhonePeEditorLayer id="receipt.header"><div className="px-3 pt-3 text-center">
        {config.receipt.showSuccessIcon && <span className="mx-auto grid h-9 w-9 place-items-center rounded-full" style={{ backgroundColor: config.receipt.successIconColor, color: "white" }}><Check className="h-5 w-5" /></span>}
        <PhonePeEditorLayer id="receipt.status"><p className="mt-2 text-[10px] font-bold" style={{ color: config.receipt.headerColor }}>{txn.status === "success" ? "SIMULATED PAYMENT SUCCESSFUL" : `SIMULATED ${statusMeta(txn.status).label.toUpperCase()}`}</p></PhonePeEditorLayer>
        <PhonePeEditorLayer id="receipt.header.name"><p className="mt-1 truncate text-xs font-bold">{txn.beneficiaryName}</p></PhonePeEditorLayer>
        <PhonePeEditorLayer id="receipt.amount"><p className="text-xl font-bold tabular-nums">{formatINR(txn.amount)}</p></PhonePeEditorLayer>
        <PhonePeEditorLayer id="receipt.header.dateTime"><p className="text-[9px] text-muted-foreground">{date.toLocaleDateString("en-IN")} · {date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p></PhonePeEditorLayer>
      </div></PhonePeEditorLayer>
      {config.receipt.showRecipient && <PhonePeEditorLayer id="receipt.recipient"><div className="mx-3 mt-2 flex items-center gap-2 border-t border-border pt-2">{config.receipt.showLogo && <PhonePeEditorLayer id="receipt.recipient.logo"><BankLogo bank={receiverBank} size="sm" /></PhonePeEditorLayer>}<div className="min-w-0"><PhonePeEditorLayer id="receipt.recipient.direction"><p className="text-[8px] font-semibold text-muted-foreground">PAID TO · DEMO</p></PhonePeEditorLayer><PhonePeEditorLayer id="receipt.recipient.name"><p className="truncate text-[9px] font-medium">{txn.beneficiaryName}</p></PhonePeEditorLayer>{txn.accountNumber ? <><PhonePeEditorLayer id="receipt.recipient.account"><p className="truncate text-[8px] text-muted-foreground">{maskPhonePeAccount(txn.accountNumber)}</p></PhonePeEditorLayer><PhonePeEditorLayer id="receipt.recipient.bank"><p className="truncate text-[8px] text-muted-foreground">{receiverBank?.name ?? txn.bankName ?? "Bank details unavailable"}</p></PhonePeEditorLayer></> : txn.upiId && <PhonePeEditorLayer id="receipt.recipient.account"><p className="truncate text-[8px] text-muted-foreground">UPI ID: {maskUpiId(txn.upiId)}</p></PhonePeEditorLayer>}</div></div></PhonePeEditorLayer>}
      {config.receipt.showSource && <PhonePeEditorLayer id="receipt.source"><div className="mx-3 mt-2 flex items-center gap-2 border-t border-border pt-2">{config.receipt.showLogo && <PhonePeEditorLayer id="receipt.source.logo"><BankLogo bank={senderBank} size="sm" /></PhonePeEditorLayer>}<div className="min-w-0"><PhonePeEditorLayer id="receipt.source.label"><p className="text-[8px] font-semibold text-muted-foreground">{config.receipt.labels.debitedFrom.toUpperCase()} · DEMO</p></PhonePeEditorLayer><PhonePeEditorLayer id="receipt.source.bank"><p className="truncate text-[9px] font-medium">{senderBank?.name ?? txn.fromBankName ?? "Source account"}</p></PhonePeEditorLayer><PhonePeEditorLayer id="receipt.source.account"><p className="truncate text-[8px] text-muted-foreground">{maskPhonePeAccount(txn.fromAccountMasked) || "Account number not available"}</p></PhonePeEditorLayer></div></div></PhonePeEditorLayer>}
      {config.receipt.showTransaction && <PhonePeEditorLayer id="receipt.transaction"><div className="mx-3 mt-2 space-y-1 border-t border-border pt-2 text-[8px]"><div className="flex justify-between gap-1"><PhonePeEditorLayer id="receipt.transactionId.label"><span className="text-muted-foreground">{applicationReferenceLabel(config)}</span></PhonePeEditorLayer><PhonePeEditorLayer id="receipt.transactionId.value"><span className="truncate">{txn.txnId || "Not provided"}</span></PhonePeEditorLayer></div><div className="flex justify-between gap-1"><PhonePeEditorLayer id="receipt.reference.label"><span className="text-muted-foreground">{config.receipt.labels.reference}</span></PhonePeEditorLayer><PhonePeEditorLayer id="receipt.reference.value"><span className="truncate">{txn.utr || "Not provided"}</span></PhonePeEditorLayer></div></div></PhonePeEditorLayer>}
      {config.receipt.showDateTime && <PhonePeEditorLayer id="receipt.dateTime"><div className="mx-3 mt-2 flex justify-between gap-1 border-t border-border pt-2 text-[8px]"><PhonePeEditorLayer id="receipt.dateTime.label"><span className="text-muted-foreground">{config.receipt.labels.dateTime}</span></PhonePeEditorLayer><PhonePeEditorLayer id="receipt.dateTime.value"><span>{date.toLocaleDateString("en-IN")} · {date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></PhonePeEditorLayer></div></PhonePeEditorLayer>}
      {(config.receipt.showPaymentMethod || config.receipt.showStatus) && <div className="mx-3 mt-1 space-y-1 text-[8px]">{config.receipt.showPaymentMethod && <PhonePeEditorLayer id="receipt.paymentMethod"><div className="flex justify-between gap-1"><PhonePeEditorLayer id="receipt.paymentMethod.label"><span className="text-muted-foreground">{config.receipt.labels.paymentMethod}</span></PhonePeEditorLayer><PhonePeEditorLayer id="receipt.paymentMethod.value"><span>{paymentMethodLabel(txn.paymentMethod, txn.upiId)} · simulated</span></PhonePeEditorLayer></div></PhonePeEditorLayer>}{config.receipt.showStatus && <PhonePeEditorLayer id="receipt.statusRow"><div className="flex justify-between gap-1"><span className="text-muted-foreground">{config.receipt.labels.status}</span><PhonePeEditorLayer id="receipt.status.value"><span>{statusMeta(txn.status).label} · simulated</span></PhonePeEditorLayer></div></PhonePeEditorLayer>}</div>}
      <PhonePeEditorLayer id="receipt.disclosure"><div className="mt-auto px-3 pb-3 pt-2 text-center text-[8px] font-bold leading-tight" style={{ color: config.colors.error }}><PhonePePoweredByBrand settings={settings} id="receipt.disclosure.brand" screen="receipt" textClassName="font-medium" imageClassName="mx-auto mb-0.5 block h-auto max-h-5 max-w-full w-auto object-contain" /><br /><PhonePeEditorLayer id="receipt.disclosure.simulation"><span>SIMULATED TRANSACTION RECEIPT · NOT BANK CONFIRMED</span></PhonePeEditorLayer><br /><PhonePeEditorLayer id="receipt.disclosure.footer"><span className="font-normal">{config.receipt.footer}</span></PhonePeEditorLayer></div></PhonePeEditorLayer>
    </article></PhonePeEditorLayer>
    {!previewMode && <div className="mx-auto mt-3 max-w-[340px]"><PhonePeEditorLayer id="receipt.actions.share"><Button type="button" variant="outline" className="w-full" onClick={() => void shareReceipt(txn, { demo: true })}><Share2 className="h-4 w-4" />Share simulated receipt</Button></PhonePeEditorLayer></div>}
  </div></Frame>;
}

function CopyRow({ label, value, onCopy, idPrefix, screen, inlineLabel = false, copyButtonLabel }: { label: string; value: string; onCopy: () => void; idPrefix: string; screen: PhonePeEditorScreen; inlineLabel?: boolean; copyButtonLabel?: string }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2"><div className="min-w-0">{inlineLabel && <PhonePeEditorLayer id={`${idPrefix}.label`} screen={screen} inline><span className="mr-1 text-xs text-muted-foreground">{label}</span></PhonePeEditorLayer>}<PhonePeEditorLayer id={`${idPrefix}.value`} screen={screen} inline={inlineLabel}>{inlineLabel ? <span className="break-all text-xs text-muted-foreground">{value}</span> : <p className="mt-1 break-all text-sm font-medium">{value}</p>}</PhonePeEditorLayer></div><PhonePeEditorLayer id={`${idPrefix}.copy`} screen={screen}><Button type="button" variant="ghost" size="icon" aria-label={copyButtonLabel ?? `Copy ${label}`} onClick={onCopy} className="h-9 w-9 shrink-0 text-primary"><Copy className="h-4 w-4" /></Button></PhonePeEditorLayer></div>;
}

function DetailRow({ label, value, idPrefix, screen }: { label: string; value: string; idPrefix: string; screen: PhonePeEditorScreen }) {
  return <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 text-sm"><PhonePeEditorLayer id={`${idPrefix}.label`} screen={screen}><span className="text-muted-foreground">{label}</span></PhonePeEditorLayer><PhonePeEditorLayer id={`${idPrefix}.value`} screen={screen}><span className="text-right font-medium">{value}</span></PhonePeEditorLayer></div>;
}

function ActionButton({ label, icon, idPrefix, screen, to, onClick }: { label: string; icon: React.ReactNode; idPrefix: string; screen: PhonePeEditorScreen; to?: "/history"; onClick?: () => void }) {
  const content = <><PhonePeEditorLayer id={`${idPrefix}.icon`} screen={screen}><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">{icon}</span></PhonePeEditorLayer><PhonePeEditorLayer id={`${idPrefix}.label`} screen={screen}><span className="block whitespace-nowrap text-center text-[9px] font-medium leading-tight">{label}</span></PhonePeEditorLayer></>;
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