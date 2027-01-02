/**
 * Global app settings store. One row in `app_settings` (id = 'global').
 * First-class columns cover theme + receipt; the JSONB `extras` column holds
 * every advanced customization (branding, fonts, UI preset, home toggles,
 * animation, custom colors). Realtime keeps every subscriber in sync.
 */
import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_HOME_CONFIG, normalizeHomeConfig, type HomeConfig } from "./home-config";
import { DEFAULT_SUCCESS_CONFIG, normalizeSuccessConfig, type SuccessConfig } from "./success-config";
import { DEFAULT_DETAILS_CONFIG, normalizeDetailsConfig, type DetailsConfig } from "./details-config";
import {
  DEFAULT_BANNER,
  DEFAULT_SCHEDULED,
  DEFAULT_SCREENS,
  normalizeBanner,
  normalizeScheduled,
  normalizeScreens,
  type BannerConfig,
  type ScheduledConfig,
  type ScreensConfig,
} from "./screen-config";
import { DEFAULT_DEMO_SCHEDULE, normalizeDemoSchedule, type DemoScheduleConfig } from "./demo-schedule";
import { DEFAULT_TRXN_INT, normalizeTrxnInt, type TrxnIntConfig } from "./trxn-int";
import { DEFAULT_HOME_INT, normalizeHomeInt, type HomeIntConfig } from "./home-int";
import { DEFAULT_BH_INT, normalizeBhInt, type BhIntConfig } from "./bnh-int";
import { DEFAULT_RECEIPT_INT, normalizeReceiptInt, type ReceiptIntConfig } from "./receipt-int";
import { DEFAULT_SIZE_LAYOUT, applySizeLayout, normalizeSizeLayout, rootFontSize, type SizeLayoutConfig } from "./size-layout";
import { DEFAULT_ACCOUNT_VISIBILITY, normalizeAccountVisibility, type AccountVisibility } from "./account-config";
import { DEFAULT_PHONE_PE_EDITOR, normalizePhonePeEditor, type PhonePeEditorConfig } from "./phone-pe-visual-editor";
import { DEFAULT_PHONE_PE_FAILURE_CONFIG, normalizePhonePeFailureConfig, type PhonePeFailureConfig } from "./phone-pe-failure";
import { DEFAULT_PAYTM_CONFIG, normalizePaytmConfig, type PaytmConfig } from "./paytm-config";
import {
  DEFAULT_PHONE_PE_HOME_ICON_PATHS,
  normalizePhonePeHomeIconPaths,
  PHONE_PE_HOME_ICON_IDS,
  type PhonePeHomeIconId,
} from "./phonepe-home-icons";
import {
  DEFAULT_TRANSACTION_INTERFACE,
  normalizeTransactionInterface,
  type TransactionInterfaceKey,
} from "./transaction-interface";


// ─── Accent catalog (15 presets) ──────────────────────────────────────────
export type AccentPreset = { label: string; primary: string; surface: string };
export const ACCENTS: Record<string, AccentPreset> = {
  green:   { label: "Federal Green", primary: "oklch(0.5 0.13 162)",  surface: "oklch(0.95 0.04 162)" },
  blue:    { label: "Royal Blue",    primary: "oklch(0.42 0.17 264)", surface: "oklch(0.95 0.03 264)" },
  purple:  { label: "Deep Purple",   primary: "oklch(0.48 0.2 300)",  surface: "oklch(0.95 0.04 300)" },
  indigo:  { label: "Indigo",        primary: "oklch(0.45 0.2 275)",  surface: "oklch(0.95 0.03 275)" },
  cyan:    { label: "Cyan",          primary: "oklch(0.6 0.13 210)",  surface: "oklch(0.95 0.04 210)" },
  teal:    { label: "Teal",          primary: "oklch(0.55 0.12 190)", surface: "oklch(0.95 0.04 190)" },
  emerald: { label: "Emerald",       primary: "oklch(0.55 0.15 155)", surface: "oklch(0.95 0.04 155)" },
  orange:  { label: "Orange",        primary: "oklch(0.62 0.17 55)",  surface: "oklch(0.95 0.05 55)" },
  amber:   { label: "Amber",         primary: "oklch(0.72 0.16 80)",  surface: "oklch(0.95 0.05 80)" },
  red:     { label: "Red",           primary: "oklch(0.55 0.22 25)",  surface: "oklch(0.95 0.05 25)" },
  rose:    { label: "Rose",          primary: "oklch(0.58 0.2 10)",   surface: "oklch(0.95 0.05 10)" },
  pink:    { label: "Pink",          primary: "oklch(0.62 0.2 340)",  surface: "oklch(0.95 0.05 340)" },
  brown:   { label: "Brown",         primary: "oklch(0.45 0.09 60)",  surface: "oklch(0.94 0.03 60)" },
  slate:   { label: "Slate",         primary: "oklch(0.42 0.03 250)", surface: "oklch(0.95 0.01 250)" },
  black:   { label: "Black",         primary: "oklch(0.22 0 0)",      surface: "oklch(0.94 0 0)" },
};

// ─── UI Style presets ─────────────────────────────────────────────────────
export type UiPreset = {
  label: string;
  description?: string;
  radius: string;        // --radius
  cardRadius: string;    // --radius-card
  buttonRadius: string;  // --radius-button
  density: string;       // --ui-density (px unit for gaps)
  shadow: string;        // --shadow-card
};
export const UI_PRESETS: Record<string, UiPreset> = {
  classic:      { label: "Classic",      radius: "0.65rem", cardRadius: "1.25rem", buttonRadius: "0.75rem", density: "1rem",    shadow: "0 2px 8px rgba(0,0,0,.06)" },
  modern:       { label: "Modern",       radius: "0.85rem", cardRadius: "1.5rem",  buttonRadius: "0.85rem", density: "1.1rem",  shadow: "0 4px 14px rgba(0,0,0,.08)" },
  signature:    { label: "Signature",    radius: "1rem",    cardRadius: "1.75rem", buttonRadius: "1rem",    density: "1.15rem", shadow: "0 8px 22px rgba(0,0,0,.09)" },
  premium:      { label: "Premium",      radius: "1.1rem",  cardRadius: "2rem",    buttonRadius: "1.25rem", density: "1.2rem",  shadow: "0 10px 28px rgba(0,0,0,.12)" },
  elegant:      { label: "Elegant",      radius: "0.9rem",  cardRadius: "1.6rem",  buttonRadius: "1.5rem",  density: "1.15rem", shadow: "0 6px 18px rgba(0,0,0,.08)" },
  professional: { label: "Professional", radius: "0.55rem", cardRadius: "1rem",    buttonRadius: "0.55rem", density: "1rem",    shadow: "0 2px 6px rgba(0,0,0,.05)" },
  minimal:      { label: "Minimal",      radius: "0.35rem", cardRadius: "0.75rem", buttonRadius: "0.35rem", density: "0.9rem",  shadow: "0 1px 3px rgba(0,0,0,.04)" },
  neo:          { label: "Neo",          radius: "0.5rem",  cardRadius: "1rem",    buttonRadius: "0.5rem",  density: "1rem",    shadow: "6px 6px 0 rgba(0,0,0,.9)" },
  glass:        { label: "Glass",        radius: "1rem",    cardRadius: "1.6rem",  buttonRadius: "1rem",    density: "1.1rem",  shadow: "0 8px 32px rgba(31,110,87,.18)" },
  rounded:      { label: "Rounded",      radius: "1.25rem", cardRadius: "2rem",    buttonRadius: "2rem",    density: "1.1rem",  shadow: "0 4px 14px rgba(0,0,0,.07)" },
  compact:      { label: "Compact",      radius: "0.5rem",  cardRadius: "0.9rem",  buttonRadius: "0.5rem",  density: "0.75rem", shadow: "0 2px 6px rgba(0,0,0,.05)" },
  rock:         { label: "Rock",         radius: "0.15rem", cardRadius: "0.35rem", buttonRadius: "0.15rem", density: "1rem",    shadow: "0 3px 10px rgba(0,0,0,.15)" },
  naaavii:      { label: "NAAAVII",      radius: "0.75rem", cardRadius: "1rem",    buttonRadius: "0.8rem",  density: "1rem",    shadow: "0 2px 10px rgba(24, 46, 33, .08)" },
  "pure-phone-style": {
    label: "PURE PHONE-STYLE",
    description: "Complete mobile banking-inspired interface with redesigned home, history, navigation and transaction details.",
    radius: "0.65rem",
    cardRadius: "0.75rem",
    buttonRadius: "0.65rem",
    density: "1rem",
    shadow: "0 2px 8px rgba(31, 27, 40, .07)",
  },
  "phone-pe": {
    label: "PHONE PE",
    description: "Independent violet-and-green mobile interface; all transactions remain simulated.",
    radius: "0.75rem",
    cardRadius: "0.75rem",
    buttonRadius: "1rem",
    density: "1rem",
    shadow: "0 2px 8px rgba(0,0,0,.06)",
  },
};

export type PurePhoneStyleConfig = {
  accentColor: string;
  backgroundColor: string;
  fontKey: string;
  cardRadius: string;
  buttonRadius: string;
  density: "compact" | "cozy" | "comfortable";
  promoBanners: boolean;
  appName: string;
  appLogoUrl: string;
};

export type PhonePeSectionId =
  | "home"
  | "history"
  | "details"
  | "success"
  | "receipt"
  | "navigation"
  | "appearance";

export type PhonePeAction = {
  id: string;
  label: string;
  icon: string;
  to: string;
  enabled: boolean;
};

export type PhonePeHomeContent = {
  transfers: boolean;
  offers: boolean;
  bills: boolean;
  loans: boolean;
  metals: boolean;
};

export type PhonePeHistoryConfig = {
  pageBackground: string;
  searchBackground: string;
  showHelp: boolean;
  showStatements: boolean;
  showSearch: boolean;
  showFilters: boolean;
  showSimulationNotice: boolean;
  simulationNoticeText: string;
  showMonthlyTotals: boolean;
  showStatus: boolean;
  showRecipientAccount: boolean;
  showRecipientBank: boolean;
  showSource: boolean;
  rowPadding: number;
};

export type PhonePePromo = {
  id: string;
  title: string;
  subtitle: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  enabled: boolean;
};

export type PhonePeConfig = {
  version: 1;
  enabled: boolean;
  sections: Record<PhonePeSectionId, boolean>;
  homeContent: PhonePeHomeContent;
  history: PhonePeHistoryConfig;
  colors: {
    primary: string;
    secondary: string;
    background: string;
    card: string;
    text: string;
    success: string;
    error: string;
  };
  typography: {
    fontKey: string;
    fontSize: number;
    iconSize: number;
  };
  layout: {
    heroHeight: number;
    heroImageUrl: string;
    cardRadius: number;
    buttonRadius: number;
    sectionSpacing: number;
    headerHeight: number;
    navHeight: number;
    animationSpeed: "none" | "fast" | "normal" | "slow";
    homeColumns: number;
    randomPromo: boolean;
  };
  copy: {
    heroEyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    heroButton: string;
    transfersTitle: string;
    offersTitle: string;
    billsTitle: string;
    loansTitle: string;
    metalsTitle: string;
    historyTitle: string;
    supportTitle: string;
    supportDescription: string;
    securityTitle: string;
    securityDescription: string;
    securityAction: string;
  };
  actions: PhonePeAction[];
  homeIcons: Record<PhonePeHomeIconId, string>;
  promos: PhonePePromo[];
  navigation: Array<{ id: string; label: string; icon: string; to: string }>;
  editor: PhonePeEditorConfig;
  failure: PhonePeFailureConfig;
  receipt: {
    headerColor: string;
    backgroundColor: string;
    pageBackground: string;
    successIconColor: string;
    showSuccessIcon: boolean;
    showLogo: boolean;
    showRecipient: boolean;
    showSource: boolean;
    showTransaction: boolean;
    showBankingInfo: boolean;
    showDateTime: boolean;
    showPaymentMethod: boolean;
    showStatus: boolean;
    showSupport: boolean;
    showSecurityPromo: boolean;
    actionsVisible: {
      sendAgain: boolean;
      viewHistory: boolean;
      splitExpense: boolean;
      shareReceipt: boolean;
    };
    showPromo: boolean;
    fontSizeScale: number;
    width: number;
    height: number;
    shareScale: number;
    footer: string;
    poweredByImagePath: string;
    labels: {
      bankingName: string;
      bankAccount: string;
      verification: string;
      transactionId: string;
      reference: string;
      debitedFrom: string;
      paymentMethod: string;
      status: string;
      dateTime: string;
      poweredBy: string;
      transferDetails: string;
      sendAgain: string;
      viewHistory: string;
      splitExpense: string;
      shareReceipt: string;
    };
    footerBrand: string;
  };
};

const PHONE_PE_SECTIONS: Record<PhonePeSectionId, boolean> = {
  home: true,
  history: true,
  details: true,
  success: true,
  receipt: true,
  navigation: true,
  appearance: true,
};

const PHONE_PE_HOME_CONTENT: PhonePeHomeContent = {
  transfers: true,
  offers: true,
  bills: true,
  loans: true,
  metals: true,
};

export const DEFAULT_PHONE_PE_CONFIG: PhonePeConfig = {
  version: 1,
  enabled: true,
  sections: PHONE_PE_SECTIONS,
  homeContent: PHONE_PE_HOME_CONTENT,
  history: {
    pageBackground: "#ffffff",
    searchBackground: "#f8f3fc",
    showHelp: true,
    showStatements: true,
    showSearch: true,
    showFilters: true,
    showSimulationNotice: true,
    simulationNoticeText: "SIMULATED TRANSACTIONS · NOT BANK CONFIRMED",
    showMonthlyTotals: true,
    showStatus: true,
    showRecipientAccount: true,
    showRecipientBank: true,
    showSource: true,
    rowPadding: 22,
  },
  colors: {
    primary: "#5f259f",
    secondary: "#7b3fc5",
    background: "#ffffff",
    card: "#ffffff",
    text: "#211d24",
    success: "#15803d",
    error: "#dc2626",
  },
  typography: { fontKey: "roboto", fontSize: 16, iconSize: 24 },
  layout: {
    heroHeight: 250,
    heroImageUrl: "",
    cardRadius: 12,
    buttonRadius: 18,
    sectionSpacing: 22,
    headerHeight: 60,
    navHeight: 64,
    animationSpeed: "normal",
    homeColumns: 4,
    randomPromo: false,
  },
  copy: {
    heroEyebrow: "\n",
    heroTitle: "Explore everyday payment tools",
    heroSubtitle: "A balance for your everyday payments",
    heroButton: "Explore balance",
    transfersTitle: "Money Transfers",
    offersTitle: "previews",
    billsTitle: "Recharge & Bills",
    loansTitle: "Loans",
    metalsTitle: "Gold, Silver & Platinum",
    historyTitle: "History",
    supportTitle: "Contact Support",
    supportDescription: "Demo support information is not configured.",
    securityTitle: "Fingerprint security",
    securityDescription: "Biometric payments are not enabled in this demo. Check your device settings for available security options.",
    securityAction: "Device security help",
  },
  actions: [
    { id: "mobile", label: "To Mobile Number", icon: "Smartphone", to: "/pay-anyone", enabled: true },
    { id: "bank", label: "To Bank & Self A/c", icon: "Landmark", to: "/to-bank", enabled: true },
    { id: "wallet", label: "Wallet", icon: "Wallet", to: "/manage-accounts", enabled: true },
    { id: "balance", label: "Check Balance", icon: "Eye", to: "/balance", enabled: true },
  ],
  homeIcons: DEFAULT_PHONE_PE_HOME_ICON_PATHS,
  promos: [
    { id: "cashback", title: "Cashback", subtitle: "Demo rewards preview", mediaUrl: "", mediaType: "image", enabled: true },
  ],
  editor: DEFAULT_PHONE_PE_EDITOR,
  failure: DEFAULT_PHONE_PE_FAILURE_CONFIG,
  navigation: [
    { id: "home", label: "Home", icon: "House", to: "/" },
    { id: "search", label: "Search", icon: "Search", to: "/pay-anyone" },
    { id: "scan", label: "QR / Scan", icon: "QrCode", to: "/scan" },
    { id: "alerts", label: "Alerts", icon: "Bell", to: "/alerts" },
    { id: "history", label: "History", icon: "Clock3", to: "/history" },
  ],
  receipt: {
    headerColor: "#15803d",
    backgroundColor: "#ffffff",
    pageBackground: "#f4f4f5",
    successIconColor: "#15803d",
    showSuccessIcon: true,
    showLogo: true,
    showRecipient: true,
    showSource: true,
    showTransaction: true,
    showBankingInfo: true,
    showDateTime: true,
    showPaymentMethod: true,
    showStatus: true,
    showSupport: true,
    showSecurityPromo: true,
    actionsVisible: { sendAgain: true, viewHistory: true, splitExpense: true, shareReceipt: true },
    showPromo: false,
    fontSizeScale: 1,
    width: 1080,
    height: 1750,
    shareScale: 2,
    footer: "",
    poweredByImagePath: "",
    labels: {
      bankingName: "Banking Name",
      bankAccount: "Bank Account",
      verification: "Demo information · not bank verified",
      transactionId: "Application transaction reference",
      reference: "Simulated UTR / reference number",
      debitedFrom: "Debited from",
      paymentMethod: "Payment method",
      status: "Transaction status",
      dateTime: "Transaction date & time",
      poweredBy: "Powered by",
      transferDetails: "Transfer Details",
      sendAgain: "Send Again",
      viewHistory: "View History",
      splitExpense: "Split Expense",
      shareReceipt: "Share Receipt",
    },
    footerBrand: "",
  },
};

const PHONE_PE_COLOR_CHOICES = [
  "#5f259f", "#673ab7", "#7b1fa2", "#4527a0", "#3949ab", "#1e88e5", "#00897b", "#2e7d32",
  "#558b2f", "#c0a000", "#ef6c00", "#d84315", "#c62828", "#ad1457", "#37474f",
];

const PHONE_PE_ROUTE_IDS = new Set(["/", "/pay-anyone", "/to-bank", "/manage-accounts", "/balance", "/recharge", "/explore", "/alerts", "/scan", "/history"]);

export const PHONE_PE_POWERED_BY_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
const PHONE_PE_POWERED_BY_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function isAllowedPhonePePoweredByImage(file: { type: string; size: number }): boolean {
  return PHONE_PE_POWERED_BY_IMAGE_TYPES.has(file.type)
    && Number.isFinite(file.size)
    && file.size > 0
    && file.size <= PHONE_PE_POWERED_BY_IMAGE_MAX_BYTES;
}

export function normalizePhonePePoweredByImagePath(value: unknown): string {
  return typeof value === "string"
    && /^branding\/phonepe-powered-by-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/i.test(value)
    ? value
    : "";
}

export function normalizePhonePeConfig(input?: Partial<PhonePeConfig> | null): PhonePeConfig {
  const source = input && input.version === 1 ? input : {};
  const colors = { ...DEFAULT_PHONE_PE_CONFIG.colors, ...(source.colors ?? {}) };
  const copy = { ...DEFAULT_PHONE_PE_CONFIG.copy, ...(source.copy ?? {}) };
  const history = { ...DEFAULT_PHONE_PE_CONFIG.history, ...(source.history ?? {}) };
  const typography = { ...DEFAULT_PHONE_PE_CONFIG.typography, ...(source.typography ?? {}) };
  const layout = { ...DEFAULT_PHONE_PE_CONFIG.layout, ...(source.layout ?? {}) };
  const receipt = { ...DEFAULT_PHONE_PE_CONFIG.receipt, ...(source.receipt ?? {}) };
  const receiptLabels = {
    ...DEFAULT_PHONE_PE_CONFIG.receipt.labels,
    ...(receipt.labels && typeof receipt.labels === "object" ? receipt.labels : {}),
  };
  const validColor = (value: string, fallback: string) => /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
  const clamp = (value: number, min: number, max: number, fallback: number) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  const sections = { ...PHONE_PE_SECTIONS, ...(source.sections ?? {}) };
  const homeContent = { ...PHONE_PE_HOME_CONTENT, ...(source.homeContent ?? {}) };
  const actions = Array.isArray(source.actions) ? source.actions.map((action, index) => {
    const fallback = DEFAULT_PHONE_PE_CONFIG.actions[index % DEFAULT_PHONE_PE_CONFIG.actions.length];
    return {
      id: typeof action.id === "string" ? action.id.slice(0, 40) : fallback.id,
      label: typeof action.label === "string" ? action.label.slice(0, 40) : fallback.label,
      icon: typeof action.icon === "string" ? action.icon.slice(0, 32) : fallback.icon,
      to: PHONE_PE_ROUTE_IDS.has(action.to) ? action.to : fallback.to,
      enabled: action.enabled !== false,
    };
  }).slice(0, 12) : DEFAULT_PHONE_PE_CONFIG.actions;
  const promos = Array.isArray(source.promos) ? source.promos.map((promo, index) => ({
    id: typeof promo.id === "string" ? promo.id.slice(0, 40) : `promo-${index}`,
    title: typeof promo.title === "string" ? promo.title.slice(0, 72) : "",
    subtitle: typeof promo.subtitle === "string" ? promo.subtitle.slice(0, 140) : "",
    mediaUrl: typeof promo.mediaUrl === "string" && (promo.mediaType === "video" ? /^https:\/\//i.test(promo.mediaUrl) : (/^https:\/\//i.test(promo.mediaUrl) || /^data:image\/(?:png|jpeg|webp);base64,/i.test(promo.mediaUrl))) && promo.mediaUrl.length <= 380_000 ? promo.mediaUrl : "",
    mediaType: promo.mediaType === "video" && /^https:\/\//i.test(promo.mediaUrl) ? "video" as const : "image" as const,
    enabled: promo.enabled !== false,
  })).slice(0, 12) : [];
  const navigation = Array.isArray(source.navigation) ? source.navigation.map((item, index) => {
    const fallback = DEFAULT_PHONE_PE_CONFIG.navigation[index % DEFAULT_PHONE_PE_CONFIG.navigation.length];
    return {
      id: typeof item.id === "string" ? item.id.slice(0, 24) : fallback.id,
      label: typeof item.label === "string" ? item.label.slice(0, 24) : fallback.label,
      icon: typeof item.icon === "string" ? item.icon.slice(0, 32) : fallback.icon,
      to: PHONE_PE_ROUTE_IDS.has(item.to) ? item.to : fallback.to,
    };
  }).slice(0, 5) : DEFAULT_PHONE_PE_CONFIG.navigation;

  return {
    version: 1,
    enabled: source.enabled !== false,
    sections: Object.fromEntries(Object.entries(sections).map(([key, value]) => [key, value !== false])) as Record<PhonePeSectionId, boolean>,
    homeContent: Object.fromEntries(Object.entries(homeContent).map(([key, value]) => [key, value !== false])) as PhonePeHomeContent,
    history: {
      pageBackground: validColor(history.pageBackground, DEFAULT_PHONE_PE_CONFIG.history.pageBackground),
      searchBackground: validColor(history.searchBackground, DEFAULT_PHONE_PE_CONFIG.history.searchBackground),
      showHelp: history.showHelp !== false,
      showStatements: history.showStatements !== false,
      showSearch: history.showSearch !== false,
      showFilters: history.showFilters !== false,
      showSimulationNotice: history.showSimulationNotice !== false,
      simulationNoticeText: typeof history.simulationNoticeText === "string" && history.simulationNoticeText.trim()
        ? history.simulationNoticeText.trim().slice(0, 160)
        : DEFAULT_PHONE_PE_CONFIG.history.simulationNoticeText,
      showMonthlyTotals: history.showMonthlyTotals !== false,
      showStatus: history.showStatus !== false,
      showRecipientAccount: history.showRecipientAccount !== false,
      showRecipientBank: history.showRecipientBank !== false,
      showSource: history.showSource !== false,
      rowPadding: clamp(history.rowPadding, 12, 36, DEFAULT_PHONE_PE_CONFIG.history.rowPadding),
    },
    colors: Object.fromEntries(Object.entries(DEFAULT_PHONE_PE_CONFIG.colors).map(([key, fallback]) => [key, validColor(colors[key as keyof typeof colors], fallback)])) as PhonePeConfig["colors"],
    typography: {
      fontKey: FONTS[typography.fontKey] ? typography.fontKey : DEFAULT_PHONE_PE_CONFIG.typography.fontKey,
      fontSize: clamp(typography.fontSize, 12, 22, DEFAULT_PHONE_PE_CONFIG.typography.fontSize),
      iconSize: clamp(typography.iconSize, 14, 36, DEFAULT_PHONE_PE_CONFIG.typography.iconSize),
    },
    layout: {
      heroHeight: clamp(layout.heroHeight, 140, 440, DEFAULT_PHONE_PE_CONFIG.layout.heroHeight),
      heroImageUrl: typeof layout.heroImageUrl === "string" && (/^https:\/\//i.test(layout.heroImageUrl) || /^data:image\/(?:png|jpeg|webp);base64,/i.test(layout.heroImageUrl)) && layout.heroImageUrl.length <= 380_000 ? layout.heroImageUrl : "",
      cardRadius: clamp(layout.cardRadius, 0, 36, DEFAULT_PHONE_PE_CONFIG.layout.cardRadius),
      buttonRadius: clamp(layout.buttonRadius, 0, 36, DEFAULT_PHONE_PE_CONFIG.layout.buttonRadius),
      sectionSpacing: clamp(layout.sectionSpacing, 8, 48, DEFAULT_PHONE_PE_CONFIG.layout.sectionSpacing),
      headerHeight: clamp(layout.headerHeight, 44, 96, DEFAULT_PHONE_PE_CONFIG.layout.headerHeight),
      navHeight: clamp(layout.navHeight, 52, 100, DEFAULT_PHONE_PE_CONFIG.layout.navHeight),
      animationSpeed: (["none", "fast", "normal", "slow"] as const).includes(layout.animationSpeed) ? layout.animationSpeed : DEFAULT_PHONE_PE_CONFIG.layout.animationSpeed,
      homeColumns: clamp(layout.homeColumns, 2, 5, DEFAULT_PHONE_PE_CONFIG.layout.homeColumns),
      randomPromo: layout.randomPromo === true,
    },
    copy: Object.fromEntries(Object.entries(DEFAULT_PHONE_PE_CONFIG.copy).map(([key, fallback]) => {
      const value = copy[key as keyof typeof copy];
      const maxLength = key === "securityDescription" ? 180 : key === "supportDescription" ? 120 : 72;
      return [key, typeof value === "string" ? value.slice(0, maxLength) : fallback];
    })) as PhonePeConfig["copy"],
    actions,
    homeIcons: normalizePhonePeHomeIconPaths(source.homeIcons),
    promos,
    editor: normalizePhonePeEditor(source.editor),
    failure: normalizePhonePeFailureConfig(source.failure),
    navigation: navigation.length === 5 ? navigation : DEFAULT_PHONE_PE_CONFIG.navigation,
    receipt: {
      headerColor: validColor(receipt.headerColor, DEFAULT_PHONE_PE_CONFIG.receipt.headerColor),
      backgroundColor: validColor(receipt.backgroundColor, DEFAULT_PHONE_PE_CONFIG.receipt.backgroundColor),
      pageBackground: validColor(receipt.pageBackground, DEFAULT_PHONE_PE_CONFIG.receipt.pageBackground),
      successIconColor: validColor(receipt.successIconColor, DEFAULT_PHONE_PE_CONFIG.receipt.successIconColor),
      showSuccessIcon: receipt.showSuccessIcon !== false,
      showLogo: receipt.showLogo !== false,
      showRecipient: receipt.showRecipient !== false,
      showSource: receipt.showSource !== false,
      showTransaction: receipt.showTransaction !== false,
      showBankingInfo: receipt.showBankingInfo !== false,
      showDateTime: receipt.showDateTime !== false,
      showPaymentMethod: receipt.showPaymentMethod !== false,
      showStatus: receipt.showStatus !== false,
      showSupport: receipt.showSupport !== false,
      showSecurityPromo: receipt.showSecurityPromo !== false,
      actionsVisible: {
        sendAgain: receipt.actionsVisible?.sendAgain !== false,
        viewHistory: receipt.actionsVisible?.viewHistory !== false,
        splitExpense: receipt.actionsVisible?.splitExpense !== false,
        shareReceipt: receipt.actionsVisible?.shareReceipt !== false,
      },
      showPromo: receipt.showPromo === true,
      fontSizeScale: clamp(receipt.fontSizeScale, 0.75, 1.5, DEFAULT_PHONE_PE_CONFIG.receipt.fontSizeScale),
      width: clamp(receipt.width, 360, 1600, DEFAULT_PHONE_PE_CONFIG.receipt.width),
      height: clamp(receipt.height, 600, 2400, DEFAULT_PHONE_PE_CONFIG.receipt.height),
      shareScale: clamp(receipt.shareScale, 1, 3, DEFAULT_PHONE_PE_CONFIG.receipt.shareScale),
      footer: typeof receipt.footer === "string" ? receipt.footer.slice(0, 140) : DEFAULT_PHONE_PE_CONFIG.receipt.footer,
      poweredByImagePath: normalizePhonePePoweredByImagePath(receipt.poweredByImagePath),
      footerBrand: typeof receipt.footerBrand === "string" ? receipt.footerBrand.slice(0, 48) : DEFAULT_PHONE_PE_CONFIG.receipt.footerBrand,
      labels: Object.fromEntries(Object.entries(DEFAULT_PHONE_PE_CONFIG.receipt.labels).map(([key, fallback]) => {
        const value = receiptLabels[key as keyof typeof receiptLabels];
        return [key, typeof value === "string" ? value.slice(0, 64) : fallback];
      })) as PhonePeConfig["receipt"]["labels"],
    },
  };
}

export const DEFAULT_PURE_PHONE_STYLE_CONFIG: PurePhoneStyleConfig = {
  accentColor: "#6739a6",
  backgroundColor: "#ffffff",
  fontKey: "roboto",
  cardRadius: "0.75rem",
  buttonRadius: "0.65rem",
  density: "cozy",
  promoBanners: true,
  appName: "",
  appLogoUrl: "",
};

function normalizeCssRadius(value: string | undefined, fallback: string) {
  return value && /^(?:\d+(?:\.\d+)?)(?:px|rem|em|%)$/.test(value) ? value : fallback;
}

function normalizeHexColor(value: string | undefined, fallback: string) {
  return value && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

export function normalizePurePhoneStyleConfig(
  input?: Partial<PurePhoneStyleConfig> | null,
): PurePhoneStyleConfig {
  const merged = { ...DEFAULT_PURE_PHONE_STYLE_CONFIG, ...(input ?? {}) };
  return {
    ...merged,
    accentColor: normalizeHexColor(merged.accentColor, DEFAULT_PURE_PHONE_STYLE_CONFIG.accentColor),
    backgroundColor: normalizeHexColor(merged.backgroundColor, DEFAULT_PURE_PHONE_STYLE_CONFIG.backgroundColor),
    fontKey: FONTS[merged.fontKey] ? merged.fontKey : DEFAULT_PURE_PHONE_STYLE_CONFIG.fontKey,
    cardRadius: normalizeCssRadius(merged.cardRadius, DEFAULT_PURE_PHONE_STYLE_CONFIG.cardRadius),
    buttonRadius: normalizeCssRadius(merged.buttonRadius, DEFAULT_PURE_PHONE_STYLE_CONFIG.buttonRadius),
    density: (["compact", "cozy", "comfortable"] as const).includes(merged.density)
      ? merged.density
      : DEFAULT_PURE_PHONE_STYLE_CONFIG.density,
    promoBanners: merged.promoBanners !== false,
    appName: typeof merged.appName === "string" ? merged.appName.slice(0, 48) : "",
    appLogoUrl: typeof merged.appLogoUrl === "string" ? merged.appLogoUrl.slice(0, 2048) : "",
  };
}

export type NaaaviiConfig = {
  primary: string;
  background: string;
  cardRadius: string;
  buttonRadius: string;
  fontKey: string;
  textScale: "small" | "normal" | "large";
  bottomNavStyle: "labels" | "icons";
  animationSpeed: "fast" | "medium" | "slow";
};

export const DEFAULT_NAAAVII_CONFIG: NaaaviiConfig = {
  primary: "#11834f",
  background: "#ffffff",
  cardRadius: "1rem",
  buttonRadius: "0.8rem",
  fontKey: "manrope",
  textScale: "normal",
  bottomNavStyle: "labels",
  animationSpeed: "medium",
};

export function normalizeNaaaviiConfig(input?: Partial<NaaaviiConfig> | null): NaaaviiConfig {
  const merged = { ...DEFAULT_NAAAVII_CONFIG, ...(input ?? {}) };
  return {
    ...merged,
    fontKey: FONTS[merged.fontKey] ? merged.fontKey : DEFAULT_NAAAVII_CONFIG.fontKey,
    textScale: (["small", "normal", "large"] as const).includes(merged.textScale) ? merged.textScale : "normal",
    bottomNavStyle: merged.bottomNavStyle === "icons" ? "icons" : "labels",
    animationSpeed: (["fast", "medium", "slow"] as const).includes(merged.animationSpeed) ? merged.animationSpeed : "medium",
  };
}

// ─── Fonts ────────────────────────────────────────────────────────────────
export const FONTS: Record<string, { label: string; family: string; googleCss?: string }> = {
  inter:      { label: "Inter",      family: "'Inter', system-ui, sans-serif",
                googleCss: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" },
  poppins:    { label: "Poppins",    family: "'Poppins', system-ui, sans-serif",
                googleCss: "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" },
  roboto:     { label: "Roboto",     family: "'Roboto', system-ui, sans-serif",
                googleCss: "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700;900&display=swap" },
  manrope:    { label: "Manrope",    family: "'Manrope', system-ui, sans-serif",
                googleCss: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" },
  nunito:     { label: "Nunito",     family: "'Nunito', system-ui, sans-serif",
                googleCss: "https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800&display=swap" },
  montserrat: { label: "Montserrat", family: "'Montserrat', system-ui, sans-serif",
                googleCss: "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" },
  jakarta:    { label: "Plus Jakarta Sans", family: "'Plus Jakarta Sans', system-ui, sans-serif",
                googleCss: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" },
  system:     { label: "System",     family: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" },
};

export type BrandingConfig = {
  version: 1;
  tagline: string;
  logoPath: string;
  logoVisible: boolean;
  logoSize: number;
  logoX: number;
  logoY: number;
  nameX: number;
  nameY: number;
  textAlignment: "left" | "center" | "right";
  faviconPath: string;
  faviconUrl: string;
  faviconMimeType: string;
  brandColor: string;
  headerBackground: string;
  fontKey: string;
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700 | 800;
  headerSpacing: number;
};

export const DEFAULT_APP_NAME = "FreedomPay";

export const DEFAULT_BRANDING_CONFIG: BrandingConfig = {
  version: 1,
  tagline: "UPI payments · demo",
  logoPath: "",
  logoVisible: true,
  logoSize: 40,
  logoX: 36,
  logoY: 50,
  nameX: 64,
  nameY: 50,
  textAlignment: "left",
  faviconPath: "",
  faviconUrl: "",
  faviconMimeType: "image/png",
  brandColor: "",
  headerBackground: "",
  fontKey: "jakarta",
  fontSize: 16,
  fontWeight: 700,
  headerSpacing: 12,
};

export function normalizeBrandingConfig(input?: Partial<BrandingConfig> | null): BrandingConfig {
  const source = input && input.version === 1 ? input : {};
  const merged = { ...DEFAULT_BRANDING_CONFIG, ...source };
  const clamp = (value: number, min: number, max: number, fallback: number) =>
    Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  const color = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value) ? value : "";
  const assetPath = (value: string, kind: "logo" | "favicon") =>
    typeof value === "string" && new RegExp(`^branding/${kind}-[0-9a-f-]{36}\\.(png|jpg|webp|ico)$`).test(value)
      ? value
      : "";
  const weights = [400, 500, 600, 700, 800] as const;
  return {
    version: 1,
    tagline: typeof merged.tagline === "string" ? merged.tagline.slice(0, 100) : DEFAULT_BRANDING_CONFIG.tagline,
    logoPath: assetPath(merged.logoPath, "logo"),
    logoVisible: merged.logoVisible !== false,
    logoSize: clamp(merged.logoSize, 24, 96, DEFAULT_BRANDING_CONFIG.logoSize),
    logoX: clamp(merged.logoX, 0, 100, DEFAULT_BRANDING_CONFIG.logoX),
    logoY: clamp(merged.logoY, 0, 100, DEFAULT_BRANDING_CONFIG.logoY),
    nameX: clamp(merged.nameX, 0, 100, DEFAULT_BRANDING_CONFIG.nameX),
    nameY: clamp(merged.nameY, 0, 100, DEFAULT_BRANDING_CONFIG.nameY),
    textAlignment: (['left', 'center', 'right'] as const).includes(merged.textAlignment) ? merged.textAlignment : "left",
    faviconPath: assetPath(merged.faviconPath, "favicon"),
    faviconUrl: typeof merged.faviconUrl === "string" && merged.faviconUrl.length <= 2048 ? merged.faviconUrl : "",
    faviconMimeType: ["image/png", "image/jpeg", "image/webp", "image/x-icon", "image/vnd.microsoft.icon"].includes(merged.faviconMimeType) ? merged.faviconMimeType : "image/png",
    brandColor: color(merged.brandColor),
    headerBackground: color(merged.headerBackground),
    fontKey: FONTS[merged.fontKey] ? merged.fontKey : DEFAULT_BRANDING_CONFIG.fontKey,
    fontSize: clamp(merged.fontSize, 12, 32, DEFAULT_BRANDING_CONFIG.fontSize),
    fontWeight: weights.includes(merged.fontWeight) ? merged.fontWeight : DEFAULT_BRANDING_CONFIG.fontWeight,
    headerSpacing: clamp(merged.headerSpacing, 0, 40, DEFAULT_BRANDING_CONFIG.headerSpacing),
  };
}

// ─── Home page toggles ────────────────────────────────────────────────────
export type HomeToggles = {
  showPromo: boolean;
  showCashback: boolean;
  showRewards: boolean;
  showQuickActions: boolean;
  showRecentTxn: boolean;
  showBalance: boolean;
  showSearch: boolean;
  showRechargeBills: boolean;
  showTravel: boolean;
};

export type AppSettings = {
  // First-class columns
  themeMode: "light" | "dark" | "system";
  nightModeSchedule: NightModeSchedule;
  accent: string;
  receiptPoweredBy: string;
  receiptFooter: string;
  receiptBankName: string;
  receiptTheme: string;
  successMessage: string;

  // Extras (jsonb)
  appName: string;
  shortName: string;
  footerName: string;
  appLogoUrl: string;
  branding: BrandingConfig;
  homeVideoHeader: HomeVideoHeaderConfig;
  /** Runtime-only signed URL; only homeVideoHeader.videoPath is persisted. */
  homeVideoHeaderVideoUrl: string;
  /** Runtime-only signed URL; only homeVideoHeader.posterPath is persisted. */
  homeVideoHeaderPosterUrl: string;

  uiPreset: string;
  transactionInterface: TransactionInterfaceKey;
  naaaviiPresetAvailable: boolean;
  naaaviiConfig: NaaaviiConfig;
  purePhoneStylePresetAvailable: boolean;
  purePhoneStyleConfig: PurePhoneStyleConfig;
  phonePePresetAvailable: boolean;
  phonePeConfig: PhonePeConfig;
  /** Runtime-only signed URL; only phonePeConfig.receipt.poweredByImagePath is persisted. */
  phonePePoweredByImageUrl: string;
  /** Runtime-only signed URLs; PHONE PE home icon paths are persisted in phonePeConfig.homeIcons. */
  phonePeHomeIconUrls: Record<PhonePeHomeIconId, string>;
  paytmConfig: PaytmConfig;
  fontKey: string;
  buttonStyle: "rounded" | "square" | "pill" | "sharp" | "large" | "small";

  animationsEnabled: boolean;
  animationSpeed: "fast" | "medium" | "slow";

  // Custom color overrides (empty string = use accent preset)
  primaryOverride: string;
  backgroundOverride: string;
  cardOverride: string;
  successColor: string;
  errorColor: string;
  warningColor: string;

  // Success screen
  successBg: string;
  successCardBg: string;
  successIconColor: string;
  successTextColor: string;
  successButtonRadius: string;

  // Receipt
  receiptBg: string;
  receiptAccent: string;
  receiptFontScale: number; // 0.9–1.2
  bannerVisible: boolean;

  // Advanced UI overrides
  cardRadiusOverride: string;    // e.g. "1.5rem" — empty = use uiPreset
  buttonRadiusOverride: string;
  shadowStrength: "none" | "sm" | "md" | "lg" | "xl";
  glassEffect: boolean;
  cardElevation: "flat" | "raised" | "floating";
  iconStyle: "outline" | "filled" | "duotone";
  listDensity: "compact" | "cozy" | "comfortable";
  compactMode: boolean;
  textScale: "small" | "normal" | "large";
  headerStyle: "solid" | "gradient" | "minimal";
  bottomNavStyle: "labels" | "icons" | "hidden";
  successAnimationStyle: "check" | "confetti" | "pulse" | "none";

  // Home
  home: HomeToggles;
  homeConfig: HomeConfig;
  successConfig: SuccessConfig;
  detailsConfig: DetailsConfig;

  // Banner / scheduled outcomes / rearrangeable screens
  banner: BannerConfig;
  scheduled: ScheduledConfig;
  demoSchedule: DemoScheduleConfig;
  screens: ScreensConfig;

  // HOME INT — home screen interface presets
  homeInt: HomeIntConfig;

  // TRXN INT — transaction interface designer
  trxnInt: TrxnIntConfig;

  // B&H — balance & history interface designer
  bhInt: BhIntConfig;

  // RECEIPT — post-payment receipt designer
  receiptInt: ReceiptIntConfig;

  // Size & Layout — global sizing/spacing system
  sizeLayout: SizeLayoutConfig;
  accountVisibility: AccountVisibility;
};

export type ThemeMode = "light" | "dark" | "system";

export type NightModeSchedule = {
  enabled: boolean;
  startTime: string;
  endTime: string;
  timeZone: "Asia/Kolkata";
};

export type HomeVideoCrop = {
  scale: number;
  x: number;
  y: number;
};

export type HomeVideoHeaderConfig = {
  version: 1 | 2;
  enabled: boolean;
  hideHeaderContent: boolean;
  height: number;
  videoFit: "cover" | "contain";
  videoPosition: "top" | "center" | "bottom";
  videoPath: string;
  posterPath: string;
  videoOpacity: number;
  overlayOpacity: number;
  overlayColor: string;
  textContrast: "light" | "dark";
  gradientOverlay: boolean;
  autoplay: boolean;
  loop: boolean;
  muted: boolean;
  playbackRate: number;
  mobile: HomeVideoCrop;
  desktop: HomeVideoCrop;
};

export const DEFAULT_NIGHT_MODE_SCHEDULE: NightModeSchedule = {
  enabled: false,
  startTime: "22:00",
  endTime: "06:00",
  timeZone: "Asia/Kolkata",
};

export const DEFAULT_HOME_VIDEO_HEADER_CONFIG: HomeVideoHeaderConfig = {
  version: 2,
  enabled: false,
  hideHeaderContent: false,
  height: 250,
  videoFit: "cover",
  videoPosition: "top",
  videoPath: "",
  posterPath: "",
  videoOpacity: 100,
  overlayOpacity: 32,
  overlayColor: "#0b0b0d",
  textContrast: "light",
  gradientOverlay: true,
  autoplay: true,
  loop: true,
  muted: true,
  playbackRate: 1,
  mobile: { scale: 1, x: 0, y: 0 },
  desktop: { scale: 1, x: 0, y: 0 },
};

function normalizeHomeVideoCrop(input: unknown, fallback: HomeVideoCrop): HomeVideoCrop {
  const source = input && typeof input === "object" && !Array.isArray(input)
    ? input as Partial<HomeVideoCrop>
    : {};
  const clamp = (value: unknown, min: number, max: number, defaultValue: number) =>
    typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : defaultValue;
  return {
    scale: clamp(source.scale, 1, 3, fallback.scale),
    x: clamp(source.x, -50, 50, fallback.x),
    y: clamp(source.y, -50, 50, fallback.y),
  };
}

export function normalizeHomeVideoHeaderConfig(input?: Partial<HomeVideoHeaderConfig> | null): HomeVideoHeaderConfig {
  const source = input ?? {};
  const videoPath = typeof source.videoPath === "string"
    && /^branding\/home-video-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|webm)$/i.test(source.videoPath)
    ? source.videoPath
    : "";
  const posterPath = typeof source.posterPath === "string"
    && /^branding\/home-video-poster-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$/i.test(source.posterPath)
    ? source.posterPath
    : "";
  const validColor = typeof source.overlayColor === "string" && /^#[0-9a-fA-F]{6}$/.test(source.overlayColor)
    ? source.overlayColor
    : DEFAULT_HOME_VIDEO_HEADER_CONFIG.overlayColor;
  const clamp = (value: unknown, min: number, max: number, fallback: number) =>
    typeof value === "number" && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  const rates = [0.5, 0.75, 1, 1.25, 1.5, 2];
  const positions = ["top", "center", "bottom"] as const;
  const isLegacyVideoHeader = source.version === 1;
  const normalizeHeaderCrop = (input: unknown, fallback: HomeVideoCrop) => {
    const crop = normalizeHomeVideoCrop(input, fallback);
    return isLegacyVideoHeader ? { ...crop, y: fallback.y } : crop;
  };
  return {
    version: 2,
    enabled: source.enabled === true,
    hideHeaderContent: source.hideHeaderContent === true,
    height: clamp(source.height, 140, 440, DEFAULT_HOME_VIDEO_HEADER_CONFIG.height),
    videoFit: source.videoFit === "contain" ? "contain" : "cover",
    videoPosition: isLegacyVideoHeader
      ? DEFAULT_HOME_VIDEO_HEADER_CONFIG.videoPosition
      : positions.find((position) => position === source.videoPosition) ?? DEFAULT_HOME_VIDEO_HEADER_CONFIG.videoPosition,
    videoPath,
    posterPath,
    videoOpacity: clamp(source.videoOpacity, 0, 100, DEFAULT_HOME_VIDEO_HEADER_CONFIG.videoOpacity),
    overlayOpacity: clamp(source.overlayOpacity, 0, 100, DEFAULT_HOME_VIDEO_HEADER_CONFIG.overlayOpacity),
    overlayColor: validColor,
    textContrast: source.textContrast === "dark" ? "dark" : "light",
    gradientOverlay: source.gradientOverlay !== false,
    autoplay: source.autoplay !== false,
    loop: source.loop !== false,
    muted: source.muted !== false,
    playbackRate: typeof source.playbackRate === "number" && rates.includes(source.playbackRate) ? source.playbackRate : 1,
    mobile: normalizeHeaderCrop(source.mobile, DEFAULT_HOME_VIDEO_HEADER_CONFIG.mobile),
    desktop: normalizeHeaderCrop(source.desktop, DEFAULT_HOME_VIDEO_HEADER_CONFIG.desktop),
  };
}

function isValidClockTime(value: unknown): value is string {
  return typeof value === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function normalizeNightModeSchedule(input?: Partial<NightModeSchedule> | null): NightModeSchedule {
  const source = input ?? {};
  return {
    enabled: source.enabled === true,
    startTime: isValidClockTime(source.startTime) ? source.startTime : DEFAULT_NIGHT_MODE_SCHEDULE.startTime,
    endTime: isValidClockTime(source.endTime) ? source.endTime : DEFAULT_NIGHT_MODE_SCHEDULE.endTime,
    timeZone: "Asia/Kolkata",
  };
}

export function resolveThemeMode(
  mode: ThemeMode,
  schedule: NightModeSchedule,
  now: Date,
  systemPrefersDark: boolean,
): "light" | "dark" {
  if (!schedule.enabled) return mode === "system" ? (systemPrefersDark ? "dark" : "light") : mode;

  const start = Number(schedule.startTime.slice(0, 2)) * 60 + Number(schedule.startTime.slice(3, 5));
  const end = Number(schedule.endTime.slice(0, 2)) * 60 + Number(schedule.endTime.slice(3, 5));
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value);
  const minute = Number(parts.find((part) => part.type === "minute")?.value);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return "light";
  const current = hour * 60 + minute;
  const isNight = start === end || (start < end ? current >= start && current < end : current >= start || current < end);
  return isNight ? "dark" : "light";
}


const DEFAULTS: AppSettings = {
  themeMode: "light",
  nightModeSchedule: DEFAULT_NIGHT_MODE_SCHEDULE,
  accent: "green",
  receiptPoweredBy: "Powered by UPI",
  receiptFooter: "This is a system generated receipt.",
  receiptBankName: "FreedomPay",
  receiptTheme: "classic",
  successMessage: "Payment Successful",

  appName: DEFAULT_APP_NAME,
  shortName: "FP",
  footerName: DEFAULT_APP_NAME,
  appLogoUrl: "",
  branding: DEFAULT_BRANDING_CONFIG,
  homeVideoHeader: DEFAULT_HOME_VIDEO_HEADER_CONFIG,
  homeVideoHeaderVideoUrl: "",
  homeVideoHeaderPosterUrl: "",

  uiPreset: "classic",
  transactionInterface: DEFAULT_TRANSACTION_INTERFACE,
  naaaviiPresetAvailable: true,
  naaaviiConfig: DEFAULT_NAAAVII_CONFIG,
  purePhoneStylePresetAvailable: true,
  purePhoneStyleConfig: DEFAULT_PURE_PHONE_STYLE_CONFIG,
  phonePePresetAvailable: true,
  phonePeConfig: DEFAULT_PHONE_PE_CONFIG,
  phonePePoweredByImageUrl: "",
  phonePeHomeIconUrls: Object.fromEntries(PHONE_PE_HOME_ICON_IDS.map((id) => [id, ""])) as Record<PhonePeHomeIconId, string>,
  paytmConfig: DEFAULT_PAYTM_CONFIG,
  fontKey: "jakarta",
  buttonStyle: "rounded",

  animationsEnabled: true,
  animationSpeed: "medium",

  primaryOverride: "",
  backgroundOverride: "",
  cardOverride: "",
  successColor: "",
  errorColor: "",
  warningColor: "",

  successBg: "#1f6e57",
  successCardBg: "#175044",
  successIconColor: "#1f6e57",
  successTextColor: "#ffffff",
  successButtonRadius: "1rem",

  receiptBg: "#1f6e57",
  receiptAccent: "",
  receiptFontScale: 1,
  bannerVisible: true,

  cardRadiusOverride: "",
  buttonRadiusOverride: "",
  shadowStrength: "md",
  glassEffect: false,
  cardElevation: "raised",
  iconStyle: "outline",
  listDensity: "cozy",
  compactMode: false,
  textScale: "normal",
  headerStyle: "solid",
  bottomNavStyle: "labels",
  successAnimationStyle: "check",

  home: {
    showPromo: true,
    showCashback: true,
    showRewards: true,
    showQuickActions: true,
    showRecentTxn: true,
    showBalance: true,
    showSearch: true,
    showRechargeBills: true,
    showTravel: true,
  },
  homeConfig: DEFAULT_HOME_CONFIG,
  successConfig: DEFAULT_SUCCESS_CONFIG,
  detailsConfig: DEFAULT_DETAILS_CONFIG,
  banner: DEFAULT_BANNER,
  scheduled: DEFAULT_SCHEDULED,
  demoSchedule: DEFAULT_DEMO_SCHEDULE,
  screens: DEFAULT_SCREENS,
  homeInt: DEFAULT_HOME_INT,
  trxnInt: DEFAULT_TRXN_INT,
  bhInt: DEFAULT_BH_INT,
  receiptInt: DEFAULT_RECEIPT_INT,
  sizeLayout: DEFAULT_SIZE_LAYOUT,
  accountVisibility: DEFAULT_ACCOUNT_VISIBILITY,
};


const isBrowser = typeof window !== "undefined";
const CACHE_KEY = "upi.appsettings.v2";

let _settings: AppSettings = DEFAULTS;
export type SettingsLoadStatus = "loading" | "ready" | "error";
export type SettingsLoadState = { status: SettingsLoadStatus; error: string };
const SERVER_SETTINGS_LOAD_STATE: SettingsLoadState = { status: "loading", error: "" };
let _settingsLoadState: SettingsLoadState = { status: "loading", error: "" };
let _settingsVersion = 0;
let _settingsLoadPromise: Promise<void> | null = null;
let _settingsRealtimeStarted = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

if (isBrowser) {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) _settings = mergeDeep(DEFAULTS, JSON.parse(raw) as Partial<AppSettings>);
  } catch {
    /* ignore */
  }
}

function mergeDeep<T>(base: T, patch: Partial<T>): T {
  const out: Record<string, unknown> = { ...(base as unknown as Record<string, unknown>) };
  for (const k of Object.keys(patch as Record<string, unknown>)) {
    const bv = (base as Record<string, unknown>)[k];
    const pv = (patch as Record<string, unknown>)[k];
    if (pv && typeof pv === "object" && !Array.isArray(pv) && bv && typeof bv === "object") {
      out[k] = mergeDeep(bv as Record<string, unknown>, pv as Record<string, unknown>);
    } else if (pv !== undefined) {
      out[k] = pv;
    }
  }
  return out as T;
}

type DBSettings = {
  theme_mode: string;
  accent: string;
  receipt_powered_by: string;
  receipt_footer: string;
  receipt_bank_name: string;
  receipt_theme: string;
  success_message: string;
  extras: unknown;
};

export function buildBrandingSettingsPatch(settings: Pick<AppSettings, "appName" | "appLogoUrl" | "branding">) {
  const appName = settings.appName.trim();
  return {
    core: { receipt_bank_name: appName },
    extras: {
      appName,
      footerName: appName,
      appLogoUrl: settings.appLogoUrl,
      branding: normalizeBrandingConfig(settings.branding),
    },
  };
}

function mapSettings(r: DBSettings): AppSettings {
  const base: AppSettings = {
    ...DEFAULTS,
    themeMode: r.theme_mode === "dark" ? "dark" : r.theme_mode === "system" ? "system" : "light",
    accent: r.accent || DEFAULTS.accent,
    receiptPoweredBy: r.receipt_powered_by,
    receiptFooter: r.receipt_footer,
    receiptBankName: r.receipt_bank_name,
    receiptTheme: r.receipt_theme,
    successMessage: r.success_message,
  };
  const extras = r.extras && typeof r.extras === "object" && !Array.isArray(r.extras)
    ? r.extras as Partial<AppSettings>
    : {};
  const merged = mergeDeep(base, extras);
  merged.appName = typeof merged.appName === "string" ? merged.appName.slice(0, 48) : DEFAULT_APP_NAME;
  merged.appLogoUrl = typeof merged.appLogoUrl === "string" ? merged.appLogoUrl.slice(0, 2048) : "";
  merged.homeVideoHeader = normalizeHomeVideoHeaderConfig(merged.homeVideoHeader);
  merged.homeVideoHeaderVideoUrl = "";
  merged.homeVideoHeaderPosterUrl = "";
  merged.homeConfig = normalizeHomeConfig(merged.homeConfig);
  merged.successConfig = normalizeSuccessConfig(merged.successConfig);
  merged.detailsConfig = normalizeDetailsConfig(merged.detailsConfig);
  merged.banner = normalizeBanner(merged.banner);
  merged.scheduled = normalizeScheduled(merged.scheduled);
  merged.demoSchedule = normalizeDemoSchedule(merged.demoSchedule);
  merged.screens = normalizeScreens(merged.screens);
  merged.homeInt = normalizeHomeInt(merged.homeInt);
  merged.trxnInt = normalizeTrxnInt(merged.trxnInt);
  merged.bhInt = normalizeBhInt(merged.bhInt);
  merged.receiptInt = normalizeReceiptInt(merged.receiptInt);
  merged.sizeLayout = normalizeSizeLayout(merged.sizeLayout);
  merged.accountVisibility = normalizeAccountVisibility(merged.accountVisibility);
  merged.nightModeSchedule = normalizeNightModeSchedule(merged.nightModeSchedule);
  merged.naaaviiConfig = normalizeNaaaviiConfig(merged.naaaviiConfig);
  merged.purePhoneStyleConfig = normalizePurePhoneStyleConfig(merged.purePhoneStyleConfig);
  merged.phonePeConfig = normalizePhonePeConfig(merged.phonePeConfig);
  merged.phonePePoweredByImageUrl = "";
  merged.phonePeHomeIconUrls = Object.fromEntries(PHONE_PE_HOME_ICON_IDS.map((id) => [id, ""])) as Record<PhonePeHomeIconId, string>;
  merged.paytmConfig = normalizePaytmConfig(merged.paytmConfig);
  merged.branding = normalizeBrandingConfig(merged.branding);
  merged.transactionInterface = normalizeTransactionInterface(merged.transactionInterface);
  if (!UI_PRESETS[merged.uiPreset] && merged.uiPreset !== "paytm") merged.uiPreset = "classic";
  return merged;
}


// ─── Theme application (CSS variables) ────────────────────────────────────
const loadedFontHrefs = new Set<string>();
function ensureFontLoaded(key: string) {
  if (!isBrowser) return;
  const f = FONTS[key] ?? FONTS.jakarta;
  if (!f.googleCss || loadedFontHrefs.has(f.googleCss)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = f.googleCss;
  document.head.appendChild(link);
  loadedFontHrefs.add(f.googleCss);
}

const SPEED_MULT: Record<AppSettings["animationSpeed"], string> = {
  fast: "0.6",
  medium: "1",
  slow: "1.6",
};

let activeAppearanceSettings: AppSettings | null = null;
let appearanceRefreshInterval: number | null = null;
let systemColorScheme: MediaQueryList | null = null;
let lastResolvedThemeMode: "light" | "dark" | null = null;
let appearanceVisibilityListenerStarted = false;

function getResolvedTheme(settings: AppSettings) {
  return resolveThemeMode(
    settings.themeMode,
    normalizeNightModeSchedule(settings.nightModeSchedule),
    new Date(),
    systemColorScheme?.matches ?? false,
  );
}

function refreshAppearanceModeIfNeeded() {
  if (!activeAppearanceSettings) return;
  if (getResolvedTheme(activeAppearanceSettings) !== lastResolvedThemeMode) {
    applyTheme(activeAppearanceSettings);
  }
}

export function applyTheme(s: AppSettings) {
  if (!isBrowser) return;
  activeAppearanceSettings = s;
  if (!appearanceVisibilityListenerStarted) {
    document.addEventListener("visibilitychange", refreshAppearanceModeIfNeeded);
    appearanceVisibilityListenerStarted = true;
  }
  if (!systemColorScheme && typeof window.matchMedia === "function") {
    systemColorScheme = window.matchMedia("(prefers-color-scheme: dark)");
    systemColorScheme.addEventListener("change", refreshAppearanceModeIfNeeded);
  }
  if (s.nightModeSchedule.enabled && appearanceRefreshInterval === null) {
    appearanceRefreshInterval = window.setInterval(refreshAppearanceModeIfNeeded, 60_000);
  } else if (!s.nightModeSchedule.enabled && appearanceRefreshInterval !== null) {
    window.clearInterval(appearanceRefreshInterval);
    appearanceRefreshInterval = null;
  }
  const resolvedThemeMode = getResolvedTheme(s);
  lastResolvedThemeMode = resolvedThemeMode;
  const root = document.documentElement;
  const naaavii = s.uiPreset === "naaavii";
  const purePhone = s.uiPreset === "pure-phone-style";
  const phonePe = s.uiPreset === "phone-pe" && s.phonePeConfig.enabled;
  const paytm = s.uiPreset === "paytm";
  const naaaviiConfig = normalizeNaaaviiConfig(s.naaaviiConfig);
  const purePhoneConfig = normalizePurePhoneStyleConfig(s.purePhoneStyleConfig);
  const phonePeConfig = normalizePhonePeConfig(s.phonePeConfig);
  const paytmConfig = normalizePaytmConfig(s.paytmConfig);
  const branding = normalizeBrandingConfig(s.branding);
  root.dataset.uiPreset = s.uiPreset;
  root.dataset.transactionInterface = s.transactionInterface;
  root.dataset.textScale = s.textScale;
  root.dataset.listDensity = s.listDensity;
  root.classList.toggle("dark", resolvedThemeMode === "dark");
  root.dataset.themeMode = s.themeMode;
  root.dataset.resolvedTheme = resolvedThemeMode;

  const textScale = (value: AppSettings["textScale"]) => value === "small" ? 0.875 : value === "large" ? 1.125 : 1;
  const presetTextScale = naaavii ? textScale(naaaviiConfig.textScale) : 1;
  const textScaleFactor = textScale(s.textScale) * presetTextScale;
  root.style.setProperty("--text-scale-factor", String(textScaleFactor));
  const sizeLayout = normalizeSizeLayout(s.sizeLayout);
  applySizeLayout(sizeLayout);
  const activeScreenScale = Number(root.dataset.screenScale) || 1;
  root.style.fontSize = `${(paytm ? paytmConfig.typography.baseSize * sizeLayout.uiScale : rootFontSize(sizeLayout, activeScreenScale)) * textScaleFactor}px`;

  const accent = ACCENTS[s.accent] ?? ACCENTS.green;
  const primary = naaavii
    ? naaaviiConfig.primary
    : purePhone
      ? purePhoneConfig.accentColor
      : phonePe
        ? phonePeConfig.colors.primary
        : paytm
          ? paytmConfig.colors.accent
      : s.primaryOverride || accent.primary;
  const appBrandColor = paytm ? paytmConfig.colors.accent : branding.brandColor || primary;
  root.style.setProperty("--primary", appBrandColor);
  root.style.setProperty("--bank", appBrandColor);
  root.style.setProperty("--ring", appBrandColor);
  root.style.setProperty("--app-brand-color", appBrandColor);
  root.style.setProperty("--app-header-background", (paytm ? paytmConfig.branding.headerBackground : branding.headerBackground) || "transparent");
  root.style.setProperty("--app-brand-font", FONTS[paytm ? paytmConfig.typography.fontKey : branding.fontKey]?.family ?? FONTS.jakarta.family);
  root.style.setProperty("--app-brand-size", `${branding.fontSize}px`);
  root.style.setProperty("--app-brand-weight", String(branding.fontWeight));
  root.style.setProperty("--app-header-spacing", `${branding.headerSpacing}px`);
  root.dataset.brandHeaderBackground = (paytm ? paytmConfig.branding.headerBackground : branding.headerBackground) ? "set" : "clear";
  root.style.setProperty("--bank-surface", naaavii || purePhone || phonePe || paytm ? `color-mix(in oklab, ${primary} 10%, var(--background))` : accent.surface);
  root.style.setProperty("--sidebar-primary", appBrandColor);
  root.style.setProperty("--accent", appBrandColor);

  if ((naaavii || purePhone || phonePe || paytm) && resolvedThemeMode === "light") {
    const bg = phonePe ? phonePeConfig.colors.background : paytm ? paytmConfig.colors.background : purePhone ? purePhoneConfig.backgroundColor : naaaviiConfig.background;
    root.style.setProperty("--background", bg);
    const neutralText = paytm ? paytmConfig.colors.text : purePhone ? "oklch(0.22 0.015 295)" : "oklch(0.19 0.015 155)";
    const neutralBorder = purePhone ? "oklch(0.92 0.008 295)" : "oklch(0.92 0.008 155)";
    root.style.setProperty("--foreground", phonePe ? phonePeConfig.colors.text : neutralText);
    root.style.setProperty("--card", phonePe ? phonePeConfig.colors.card : paytm ? paytmConfig.colors.card : "oklch(1 0 0)");
    root.style.setProperty("--card-foreground", phonePe ? phonePeConfig.colors.text : neutralText);
    root.style.setProperty("--secondary", phonePe ? phonePeConfig.colors.background : paytm ? paytmConfig.colors.card : purePhone ? "oklch(0.97 0.008 295)" : "oklch(0.97 0.006 155)");
    root.style.setProperty("--muted", phonePe ? phonePeConfig.colors.background : paytm ? paytmConfig.colors.card : purePhone ? "oklch(0.97 0.008 295)" : "oklch(0.97 0.006 155)");
    root.style.setProperty("--muted-foreground", phonePe ? `color-mix(in srgb, ${phonePeConfig.colors.text} 64%, ${phonePeConfig.colors.background})` : paytm ? paytmConfig.colors.muted : purePhone ? "oklch(0.52 0.015 295)" : "oklch(0.52 0.015 155)");
    root.style.setProperty("--border", phonePe ? `color-mix(in srgb, ${phonePeConfig.colors.text} 14%, ${phonePeConfig.colors.background})` : paytm ? `color-mix(in srgb, ${paytmConfig.colors.text} 14%, ${paytmConfig.colors.background})` : neutralBorder);
    root.style.setProperty("--input", phonePe ? `color-mix(in srgb, ${phonePeConfig.colors.text} 20%, ${phonePeConfig.colors.background})` : paytm ? `color-mix(in srgb, ${paytmConfig.colors.text} 20%, ${paytmConfig.colors.background})` : neutralBorder);
    const success = phonePe ? phonePeConfig.colors.success : paytm ? paytmConfig.colors.success : purePhone ? "oklch(0.36 0.07 165)" : primary;
    root.style.setProperty("--success", success);
    root.style.setProperty("--success-surface", `color-mix(in oklab, ${success} 12%, white)`);
    root.style.setProperty("--radius", "0.75rem");
    const cardRadius = phonePe ? `${phonePeConfig.layout.cardRadius}px` : paytm ? `${paytmConfig.layout.cardRadius}px` : purePhone ? purePhoneConfig.cardRadius : naaaviiConfig.cardRadius;
    const buttonRadius = phonePe ? `${phonePeConfig.layout.buttonRadius}px` : paytm ? `${paytmConfig.layout.buttonRadius}px` : purePhone ? purePhoneConfig.buttonRadius : naaaviiConfig.buttonRadius;
    root.style.setProperty("--radius-card", s.cardRadiusOverride || cardRadius);
    root.style.setProperty("--radius-button", s.buttonRadiusOverride || buttonRadius);
  } else {
    for (const variable of ["--background", "--foreground", "--card", "--card-foreground", "--secondary", "--muted", "--muted-foreground", "--border", "--input", "--success", "--success-surface"]) root.style.removeProperty(variable);
    if (resolvedThemeMode === "light" && s.backgroundOverride) root.style.setProperty("--background", s.backgroundOverride); else root.style.removeProperty("--background");
    if (resolvedThemeMode === "light" && s.cardOverride) root.style.setProperty("--card", s.cardOverride); else root.style.removeProperty("--card");
    if (s.errorColor) root.style.setProperty("--destructive", s.errorColor); else root.style.removeProperty("--destructive");
  }

  const preset = UI_PRESETS[s.uiPreset] ?? UI_PRESETS.classic;
  const scaleRadius = (value: string) => `calc(${value} * ${sizeLayout.uiScale})`;
  root.style.setProperty("--radius", scaleRadius(preset.radius));
  root.style.setProperty("--radius-card", scaleRadius(s.cardRadiusOverride || (phonePe ? `${phonePeConfig.layout.cardRadius}px` : paytm ? `${paytmConfig.layout.cardRadius}px` : naaavii ? naaaviiConfig.cardRadius : purePhone ? purePhoneConfig.cardRadius : preset.cardRadius)));
  root.style.setProperty("--radius-button", scaleRadius(s.buttonRadiusOverride || (phonePe ? `${phonePeConfig.layout.buttonRadius}px` : paytm ? `${paytmConfig.layout.buttonRadius}px` : naaavii ? naaaviiConfig.buttonRadius : purePhone ? purePhoneConfig.buttonRadius : preset.buttonRadius)));
  const densityMap: Record<string, string> = { compact: "0.75rem", cozy: "1rem", comfortable: "1.25rem" };
  root.style.setProperty(
    "--ui-density",
    s.compactMode ? "0.7rem" : densityMap[s.listDensity] || preset.density,
  );
  const shadowMap: Record<string, string> = {
    none: "none",
    sm: "0 1px 3px rgba(0,0,0,.05)",
    md: "0 4px 14px rgba(0,0,0,.08)",
    lg: "0 10px 28px rgba(0,0,0,.12)",
    xl: "0 20px 40px rgba(0,0,0,.16)",
  };
  const shadowSteps: AppSettings["shadowStrength"][] = ["none", "sm", "md", "lg", "xl"];
  const strengthIndex = Math.max(0, shadowSteps.indexOf(s.shadowStrength));
  const floatingStrength = shadowSteps[Math.min(shadowSteps.length - 1, strengthIndex + 1)] ?? s.shadowStrength;
  const configuredShadow = shadowMap[s.shadowStrength] ?? preset.shadow;
  const activeShadow = s.cardElevation === "flat"
    ? "none"
    : s.cardElevation === "floating" && s.shadowStrength !== "none"
      ? shadowMap[floatingStrength] ?? configuredShadow
      : configuredShadow;
  root.style.setProperty("--shadow-card", activeShadow);

  // Data attributes for CSS hooks (used by header/nav/anim components if desired)
  root.dataset.iconStyle = s.iconStyle;
  root.dataset.headerStyle = s.headerStyle;
  root.dataset.bottomNavStyle = naaavii ? naaaviiConfig.bottomNavStyle : s.bottomNavStyle;
  root.dataset.successAnim = s.successAnimationStyle;
  root.dataset.glass = s.glassEffect ? "on" : "off";
  root.dataset.elevation = s.cardElevation;
  root.dataset.compact = s.compactMode ? "on" : "off";


  // Font
  const fontKey = naaavii ? naaaviiConfig.fontKey : purePhone ? purePhoneConfig.fontKey : phonePe ? phonePeConfig.typography.fontKey : paytm ? paytmConfig.typography.fontKey : s.fontKey;
  const font = FONTS[fontKey] ?? FONTS.jakarta;
  ensureFontLoaded(fontKey);
  ensureFontLoaded(branding.fontKey);
  root.style.setProperty("--font-sans", font.family);
  root.style.setProperty("--font-display", font.family);
  document.body.style.fontFamily = font.family;
  root.style.setProperty("--app-brand-font", FONTS[branding.fontKey]?.family ?? font.family);

  // Animations
  const animationSpeed = naaavii ? naaaviiConfig.animationSpeed : phonePe ? phonePeConfig.layout.animationSpeed === "normal" ? "medium" : phonePeConfig.layout.animationSpeed === "none" ? "fast" : phonePeConfig.layout.animationSpeed : s.animationSpeed;
  root.style.setProperty("--motion-speed", s.animationsEnabled ? SPEED_MULT[animationSpeed] : "0");
  root.style.setProperty("--naaavii-motion", s.animationsEnabled ? animationSpeed === "fast" ? "160ms" : animationSpeed === "slow" ? "360ms" : "240ms" : "0ms");
  root.dataset.animations = s.animationsEnabled ? "on" : "off";

  // Document title always reflects current app name — user asked for live update.
  const documentAppName = paytm ? paytmConfig.branding.displayName || s.appName : s.appName;
  if (documentAppName) {
    document.title = `${documentAppName} — UPI Payments`;
  }
  if (branding.faviconUrl) {
    let icon = document.querySelector<HTMLLinkElement>('link[data-app-branding-favicon="true"]');
    if (!icon) {
      icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? document.createElement("link");
      icon.rel = "icon";
      icon.dataset.appBrandingFavicon = "true";
      if (!icon.isConnected) document.head.appendChild(icon);
    }
    icon.href = branding.faviconUrl;
    icon.type = branding.faviconMimeType;
  } else {
    const icon = document.querySelector<HTMLLinkElement>('link[data-app-branding-favicon="true"]');
    if (icon) {
      icon.href = "/favicon.ico";
      icon.type = "image/x-icon";
      delete icon.dataset.appBrandingFavicon;
    }
  }

}

async function resolveBrandingAssetUrls(settings: AppSettings): Promise<AppSettings> {
  const branding = normalizeBrandingConfig(settings.branding);
  const homeVideoHeader = normalizeHomeVideoHeaderConfig(settings.homeVideoHeader);
  const phonePeConfig = normalizePhonePeConfig(settings.phonePeConfig);
  const paytmConfig = normalizePaytmConfig(settings.paytmConfig);
  let appLogoUrl = settings.appLogoUrl;
  let faviconUrl = branding.faviconUrl;
  let phonePePoweredByImageUrl = phonePeConfig.receipt.poweredByImagePath ? settings.phonePePoweredByImageUrl : "";
  const phonePeHomeIconUrls = Object.fromEntries(PHONE_PE_HOME_ICON_IDS.map((id) => [
    id,
    phonePeConfig.homeIcons[id] ? settings.phonePeHomeIconUrls[id] ?? "" : "",
  ])) as Record<PhonePeHomeIconId, string>;
  let paytmLogoUrl = paytmConfig.branding.logoUrl;
  let homeVideoHeaderVideoUrl = homeVideoHeader.videoPath ? settings.homeVideoHeaderVideoUrl : "";
  let homeVideoHeaderPosterUrl = homeVideoHeader.posterPath ? settings.homeVideoHeaderPosterUrl : "";
  const bucket = supabase.storage.from("app-branding");
  if (branding.logoPath) {
    try {
      const { data } = await bucket.createSignedUrl(branding.logoPath, 60 * 60 * 24 * 7);
      if (data?.signedUrl) appLogoUrl = data.signedUrl;
    } catch {
      // Keep the last saved URL if the storage service is temporarily unavailable.
    }
  }
  if (branding.faviconPath) {
    try {
      const { data } = await bucket.createSignedUrl(branding.faviconPath, 60 * 60 * 24 * 7);
      if (data?.signedUrl) faviconUrl = data.signedUrl;
    } catch {
      // Keep the last saved URL if the storage service is temporarily unavailable.
    }
  }
  if (phonePeConfig.receipt.poweredByImagePath) {
    try {
      const { data } = await bucket.createSignedUrl(phonePeConfig.receipt.poweredByImagePath, 60 * 60 * 24 * 7);
      if (data?.signedUrl) phonePePoweredByImageUrl = data.signedUrl;
    } catch {
      // Keep the last signed URL if the storage service is temporarily unavailable.
    }
  }
  await Promise.all(PHONE_PE_HOME_ICON_IDS.map(async (id) => {
    const path = phonePeConfig.homeIcons[id];
    if (!path) return;
    try {
      const { data } = await bucket.createSignedUrl(path, 60 * 60 * 24 * 7);
      if (data?.signedUrl) phonePeHomeIconUrls[id] = data.signedUrl;
    } catch {
      // Keep a previous signed URL if storage temporarily cannot refresh this icon.
    }
  }));
  if (paytmConfig.branding.logoPath) {
    try {
      const { data } = await bucket.createSignedUrl(paytmConfig.branding.logoPath, 60 * 60 * 24 * 7);
      if (data?.signedUrl) paytmLogoUrl = data.signedUrl;
    } catch {
      // Keep the last signed URL if the storage service is temporarily unavailable.
    }
  }
  if (homeVideoHeader.videoPath) {
    try {
      const { data } = await bucket.createSignedUrl(homeVideoHeader.videoPath, 60 * 60 * 24 * 7);
      if (data?.signedUrl) homeVideoHeaderVideoUrl = data.signedUrl;
    } catch {
      // Keep the previous signed URL if storage temporarily cannot refresh this video.
    }
  }
  if (homeVideoHeader.posterPath) {
    try {
      const { data } = await bucket.createSignedUrl(homeVideoHeader.posterPath, 60 * 60 * 24 * 7);
      if (data?.signedUrl) homeVideoHeaderPosterUrl = data.signedUrl;
    } catch {
      // Keep the previous signed URL if storage temporarily cannot refresh this poster.
    }
  }
  return {
    ...settings,
    appLogoUrl,
    branding: { ...branding, faviconUrl },
    phonePeConfig,
    phonePePoweredByImageUrl,
    phonePeHomeIconUrls,
    paytmConfig: { ...paytmConfig, branding: { ...paytmConfig.branding, logoUrl: paytmLogoUrl } },
    homeVideoHeader,
    homeVideoHeaderVideoUrl,
    homeVideoHeaderPosterUrl,
  };
}

export async function refreshBrandingAssetUrls() {
  if (!isBrowser) return;
  const refreshed = await resolveBrandingAssetUrls(_settings);
  if (refreshed.appLogoUrl !== _settings.appLogoUrl
    || refreshed.branding.faviconUrl !== _settings.branding.faviconUrl
    || refreshed.phonePePoweredByImageUrl !== _settings.phonePePoweredByImageUrl
    || PHONE_PE_HOME_ICON_IDS.some((id) => refreshed.phonePeHomeIconUrls[id] !== _settings.phonePeHomeIconUrls[id])
    || refreshed.paytmConfig.branding.logoUrl !== _settings.paytmConfig.branding.logoUrl
    || refreshed.homeVideoHeaderVideoUrl !== _settings.homeVideoHeaderVideoUrl
    || refreshed.homeVideoHeaderPosterUrl !== _settings.homeVideoHeaderPosterUrl) {
    setLocal(refreshed);
  }
}

function setLocal(s: AppSettings) {
  _settings = s;
  _settingsVersion += 1;
  if (isBrowser) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(s));
    } catch {
      // The database remains authoritative; the local cache is optional.
    }
  }
  _settingsLoadState = { status: "ready", error: "" };
  emit();
}

/** Publish an Admin-saved settings snapshot to this tab immediately. */
export function applySavedSettings(s: AppSettings) {
  setLocal(s);
}

export function applySettingsRecord(
  record: DBSettings,
  phonePeHomeIconUrls?: Record<PhonePeHomeIconId, string>,
) {
  const next = mapSettings(record);
  if (phonePeHomeIconUrls) next.phonePeHomeIconUrls = { ...phonePeHomeIconUrls };
  setLocal(next);
  return next;
}

function setLoadState(status: SettingsLoadStatus, error = "") {
  _settingsLoadState = { status, error };
  emit();
}

export async function hydrateSettings(force = false) {
  if (!isBrowser) return;
  if (_settingsLoadPromise) return _settingsLoadPromise;
  if (_settingsLoadState.status === "ready" && !force) return;

  setLoadState("loading");
  const versionAtStart = _settingsVersion;
  const task = (async () => {
    if (!_settingsRealtimeStarted) {
      _settingsRealtimeStarted = true;
      supabase
        .channel("app_settings_rt")
        .on("postgres_changes", { event: "*", schema: "public", table: "app_settings" }, (payload) => {
          const row = payload.new as { id?: unknown } | null;
          if (row?.id === "global") void hydrateSettings(true);
        })
        .subscribe();
    }

    try {
      const { data, error } = await supabase.from("app_settings").select("*").eq("id", "global").maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("The saved settings record was not found.");
      if (_settingsVersion === versionAtStart) applySavedSettings(await resolveBrandingAssetUrls(mapSettings(data as unknown as DBSettings)));
      else setLoadState("ready");
    } catch (error) {
      if (_settingsLoadState.status !== "ready") {
        console.error("[app-settings] Could not load saved settings", error);
        setLoadState("error", "Saved settings could not be loaded. Please try again.");
      }
    }
  })();
  _settingsLoadPromise = task;
  try {
    await task;
  } finally {
    _settingsLoadPromise = null;
  }
}

if (isBrowser) void hydrateSettings();

export function getSettings() {
  return _settings;
}
export function useAppSettings(): AppSettings {
  return useSyncExternalStore(subscribe, getSettings, () => DEFAULTS);
}

export function useAppSettingsLoadState(): SettingsLoadState {
  return useSyncExternalStore(subscribe, () => _settingsLoadState, () => SERVER_SETTINGS_LOAD_STATE);
}
