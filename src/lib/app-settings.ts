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
};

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
  root.classList.toggle("dark", s.themeMode === "dark");

  const accent = ACCENTS[s.accent] ?? ACCENTS.green;
  const primary = s.primaryOverride || accent.primary;
  root.style.setProperty("--primary", primary);
  root.style.setProperty("--bank", primary);
  root.style.setProperty("--ring", primary);
  root.style.setProperty("--bank-surface", accent.surface);
  root.style.setProperty("--sidebar-primary", primary);
  root.style.setProperty("--accent", primary);

  if (s.backgroundOverride) root.style.setProperty("--background", s.backgroundOverride);
  if (s.cardOverride) root.style.setProperty("--card", s.cardOverride);
  if (s.errorColor) root.style.setProperty("--destructive", s.errorColor);

  const preset = UI_PRESETS[s.uiPreset] ?? UI_PRESETS.classic;
  root.style.setProperty("--radius", preset.radius);
  root.style.setProperty("--radius-card", s.cardRadiusOverride || preset.cardRadius);
  root.style.setProperty("--radius-button", s.buttonRadiusOverride || preset.buttonRadius);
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
  root.style.setProperty("--shadow-card", shadowMap[s.shadowStrength] || preset.shadow);

  // Data attributes for CSS hooks (used by header/nav/anim components if desired)
  root.dataset.iconStyle = s.iconStyle;
  root.dataset.headerStyle = s.headerStyle;
  root.dataset.bottomNavStyle = s.bottomNavStyle;
  root.dataset.successAnim = s.successAnimationStyle;
  root.dataset.glass = s.glassEffect ? "on" : "off";
  root.dataset.elevation = s.cardElevation;
  root.dataset.compact = s.compactMode ? "on" : "off";


  // Font
  const font = FONTS[s.fontKey] ?? FONTS.jakarta;
  ensureFontLoaded(s.fontKey);
  root.style.setProperty("--font-sans", font.family);
  root.style.setProperty("--font-display", font.family);
  document.body.style.fontFamily = font.family;

  // Animations
  root.style.setProperty("--motion-speed", s.animationsEnabled ? SPEED_MULT[s.animationSpeed] : "0");
  root.dataset.animations = s.animationsEnabled ? "on" : "off";

  // Document title always reflects current app name — user asked for live update.
  if (s.appName) {
    document.title = `${s.appName} — UPI Payments`;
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
