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
import { DEFAULT_SIZE_LAYOUT, applySizeLayout, normalizeSizeLayout, type SizeLayoutConfig } from "./size-layout";
import { DEFAULT_ACCOUNT_VISIBILITY, normalizeAccountVisibility, type AccountVisibility } from "./account-config";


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
  themeMode: "light" | "dark";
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

  uiPreset: string;
  naaaviiPresetAvailable: boolean;
  naaaviiConfig: NaaaviiConfig;
  purePhoneStylePresetAvailable: boolean;
  purePhoneStyleConfig: PurePhoneStyleConfig;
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


const DEFAULTS: AppSettings = {
  themeMode: "light",
  accent: "green",
  receiptPoweredBy: "Powered by UPI",
  receiptFooter: "This is a system generated receipt.",
  receiptBankName: "FreedomPay",
  receiptTheme: "classic",
  successMessage: "Payment Successful",

  appName: "FreedomPay",
  shortName: "FP",
  footerName: "FreedomPay",
  appLogoUrl: "",

  uiPreset: "classic",
  naaaviiPresetAvailable: true,
  naaaviiConfig: DEFAULT_NAAAVII_CONFIG,
  purePhoneStylePresetAvailable: true,
  purePhoneStyleConfig: DEFAULT_PURE_PHONE_STYLE_CONFIG,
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
  extras: Record<string, unknown> | null;
};

function mapSettings(r: DBSettings): AppSettings {
  const base: AppSettings = {
    ...DEFAULTS,
    themeMode: r.theme_mode === "dark" ? "dark" : "light",
    accent: r.accent || DEFAULTS.accent,
    receiptPoweredBy: r.receipt_powered_by,
    receiptFooter: r.receipt_footer,
    receiptBankName: r.receipt_bank_name,
    receiptTheme: r.receipt_theme,
    successMessage: r.success_message,
  };
  const extras = (r.extras ?? {}) as Partial<AppSettings>;
  const merged = mergeDeep(base, extras);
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
  merged.naaaviiConfig = normalizeNaaaviiConfig(merged.naaaviiConfig);
  merged.purePhoneStyleConfig = normalizePurePhoneStyleConfig(merged.purePhoneStyleConfig);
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

export function applyTheme(s: AppSettings) {
  if (!isBrowser) return;
  const root = document.documentElement;
  const naaavii = s.uiPreset === "naaavii";
  const purePhone = s.uiPreset === "pure-phone-style";
  const naaaviiConfig = normalizeNaaaviiConfig(s.naaaviiConfig);
  const purePhoneConfig = normalizePurePhoneStyleConfig(s.purePhoneStyleConfig);
  root.dataset.uiPreset = s.uiPreset;
  root.classList.toggle("dark", !naaavii && !purePhone && s.themeMode === "dark");

  const accent = ACCENTS[s.accent] ?? ACCENTS.green;
  const primary = naaavii
    ? naaaviiConfig.primary
    : purePhone
      ? purePhoneConfig.accentColor
      : s.primaryOverride || accent.primary;
  root.style.setProperty("--primary", primary);
  root.style.setProperty("--bank", primary);
  root.style.setProperty("--ring", primary);
  root.style.setProperty("--bank-surface", naaavii || purePhone ? `color-mix(in oklab, ${primary} 10%, white)` : accent.surface);
  root.style.setProperty("--sidebar-primary", primary);
  root.style.setProperty("--accent", primary);

  if (naaavii || purePhone) {
    const bg = purePhone ? purePhoneConfig.backgroundColor : naaaviiConfig.background;
    root.style.setProperty("--background", bg);
    root.style.setProperty("--foreground", purePhone ? "oklch(0.22 0.015 295)" : "oklch(0.19 0.015 155)");
    root.style.setProperty("--card", "oklch(1 0 0)");
    root.style.setProperty("--card-foreground", purePhone ? "oklch(0.22 0.015 295)" : "oklch(0.19 0.015 155)");
    root.style.setProperty("--secondary", purePhone ? "oklch(0.97 0.008 295)" : "oklch(0.97 0.006 155)");
    root.style.setProperty("--muted", purePhone ? "oklch(0.97 0.008 295)" : "oklch(0.97 0.006 155)");
    root.style.setProperty("--muted-foreground", purePhone ? "oklch(0.52 0.015 295)" : "oklch(0.52 0.015 155)");
    root.style.setProperty("--border", purePhone ? "oklch(0.92 0.008 295)" : "oklch(0.92 0.008 155)");
    root.style.setProperty("--input", purePhone ? "oklch(0.92 0.008 295)" : "oklch(0.92 0.008 155)");
    const success = purePhone ? "oklch(0.36 0.07 165)" : primary;
    root.style.setProperty("--success", success);
    root.style.setProperty("--success-surface", `color-mix(in oklab, ${success} 12%, white)`);
    root.style.setProperty("--radius", "0.75rem");
    const cardRadius = purePhone ? purePhoneConfig.cardRadius : naaaviiConfig.cardRadius;
    const buttonRadius = purePhone ? purePhoneConfig.buttonRadius : naaaviiConfig.buttonRadius;
    root.style.setProperty("--radius-card", s.cardRadiusOverride || cardRadius);
    root.style.setProperty("--radius-button", s.buttonRadiusOverride || buttonRadius);
    document.body.style.fontSize = naaavii
      ? naaaviiConfig.textScale === "small" ? "14px" : naaaviiConfig.textScale === "large" ? "17px" : "16px"
      : "16px";
  } else {
    for (const variable of ["--background", "--foreground", "--card", "--card-foreground", "--secondary", "--muted", "--muted-foreground", "--border", "--input", "--success", "--success-surface"]) root.style.removeProperty(variable);
    document.body.style.removeProperty("font-size");
    if (s.backgroundOverride) root.style.setProperty("--background", s.backgroundOverride); else root.style.removeProperty("--background");
    if (s.cardOverride) root.style.setProperty("--card", s.cardOverride); else root.style.removeProperty("--card");
    if (s.errorColor) root.style.setProperty("--destructive", s.errorColor); else root.style.removeProperty("--destructive");
  }

  const preset = UI_PRESETS[s.uiPreset] ?? UI_PRESETS.classic;
  root.style.setProperty("--radius", preset.radius);
  root.style.setProperty("--radius-card", naaavii ? s.cardRadiusOverride || naaaviiConfig.cardRadius : purePhone ? purePhoneConfig.cardRadius : s.cardRadiusOverride || preset.cardRadius);
  root.style.setProperty("--radius-button", naaavii ? s.buttonRadiusOverride || naaaviiConfig.buttonRadius : purePhone ? purePhoneConfig.buttonRadius : s.buttonRadiusOverride || preset.buttonRadius);
  const densityMap: Record<string, string> = { compact: "0.75rem", cozy: "1rem", comfortable: "1.25rem" };
  root.style.setProperty(
    "--ui-density",
    purePhone
      ? purePhoneConfig.density === "compact" ? "0.75rem" : purePhoneConfig.density === "comfortable" ? "1.25rem" : "1rem"
      : s.compactMode ? "0.7rem" : densityMap[s.listDensity] || preset.density,
  );
  const shadowMap: Record<string, string> = {
    none: "none",
    sm: "0 1px 3px rgba(0,0,0,.05)",
    md: "0 4px 14px rgba(0,0,0,.08)",
    lg: "0 10px 28px rgba(0,0,0,.12)",
    xl: "0 20px 40px rgba(0,0,0,.16)",
  };
  root.style.setProperty("--shadow-card", naaavii || purePhone ? preset.shadow : shadowMap[s.shadowStrength] || preset.shadow);

  // Data attributes for CSS hooks (used by header/nav/anim components if desired)
  root.dataset.iconStyle = s.iconStyle;
  root.dataset.headerStyle = s.headerStyle;
  root.dataset.bottomNavStyle = naaavii ? naaaviiConfig.bottomNavStyle : s.bottomNavStyle;
  root.dataset.successAnim = s.successAnimationStyle;
  root.dataset.glass = s.glassEffect ? "on" : "off";
  root.dataset.elevation = s.cardElevation;
  root.dataset.compact = s.compactMode ? "on" : "off";


  // Font
  const fontKey = naaavii ? naaaviiConfig.fontKey : purePhone ? purePhoneConfig.fontKey : s.fontKey;
  const font = FONTS[fontKey] ?? FONTS.jakarta;
  ensureFontLoaded(fontKey);
  root.style.setProperty("--font-sans", font.family);
  root.style.setProperty("--font-display", font.family);
  document.body.style.fontFamily = font.family;

  // Animations
  const animationSpeed = naaavii ? naaaviiConfig.animationSpeed : s.animationSpeed;
  root.style.setProperty("--motion-speed", s.animationsEnabled ? SPEED_MULT[animationSpeed] : "0");
  root.style.setProperty("--naaavii-motion", s.animationsEnabled ? animationSpeed === "fast" ? "160ms" : animationSpeed === "slow" ? "360ms" : "240ms" : "0ms");
  root.dataset.animations = s.animationsEnabled ? "on" : "off";

  // Document title always reflects current app name — user asked for live update.
  const documentAppName = purePhone ? purePhoneConfig.appName || s.appName : s.appName;
  if (documentAppName) {
    document.title = `${documentAppName} — UPI Payments`;
  }

  // Size & Layout wins over the legacy text/radius knobs (applied last).
  applySizeLayout(normalizeSizeLayout(s.sizeLayout));
}

function setLocal(s: AppSettings) {
  _settings = s;
  if (isBrowser) localStorage.setItem(CACHE_KEY, JSON.stringify(s));
  applyTheme(s);
  emit();
}

/** Publish an Admin-saved settings snapshot to this tab immediately. */
export function applySavedSettings(s: AppSettings) {
  setLocal(s);
}

let _hydrated = false;
export async function hydrateSettings() {
  if (!isBrowser) return;
  if (_hydrated) return;
  _hydrated = true;
  const { data } = await supabase.from("app_settings").select("*").eq("id", "global").maybeSingle();
  if (data) setLocal(mapSettings(data as unknown as DBSettings));

  supabase
    .channel("app_settings_rt")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "app_settings" },
      (payload) => {
        if (payload.new) setLocal(mapSettings(payload.new as unknown as DBSettings));
      },
    )
    .subscribe();
}

if (isBrowser) void hydrateSettings();

export function getSettings() {
  return _settings;
}
export function useAppSettings(): AppSettings {
  return useSyncExternalStore(subscribe, getSettings, () => DEFAULTS);
}
