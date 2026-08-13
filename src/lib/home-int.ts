/**
 * HOME INT — Home Screen interface presets.
 *
 * Presentation-only presets. INT 1 is the original design, INT 2 is a
 * BHIM-style dark home, INT 3 is a POP-style premium dark home, and the
 * remaining presets are the earlier card/minimal/compact variants.
 * Every preset consumes the exact same HomeConfig data (groups, items,
 * labels, icons, order, visibility) — this file only carries which preset
 * is active and how each one is styled.
 */

export type HomeIntKey = "int1" | "bhim" | "pop" | "int2" | "int3" | "int4" | "int5" | "int6";

export type HomeIntStyle = {
  /** Colors — empty string means "inherit the app theme token". */
  primary: string;
  secondary: string;
  background: string;
  text: string;
  card: string;
  accent: string;
  icon: string;
  iconBg: string;
  border: string;
  /** Spacing / sizing (px unless noted) */
  headerSpacing: number;
  cardSpacing: number;
  sectionSpacing: number;
  fontScale: number; // 0.8 – 1.3
  iconSize: number;
  radius: number;
  quickActionSize: number;
  bannerHeight: number;
  /** Presentation options */
  buttonStyle: "pill" | "rounded" | "square";
  bottomNav: "none" | "bar" | "floating";
  qrPosition: "center" | "left" | "right" | "hidden";
  qrSize: number;
  /** Comma-separated promotional image URLs used by banner/promo areas. */
  bannerImages: string;
  bannerText: string;
};

export type HomeIntConfig = {
  active: HomeIntKey;
  presets: Record<HomeIntKey, HomeIntStyle>;
};

export const HOME_INT_KEYS: HomeIntKey[] = [
  "int1",
  "bhim",
  "pop",
  "int2",
  "int3",
  "int4",
  "int5",
  "int6",
];

export const HOME_INT_META: Record<HomeIntKey, { label: string; desc: string }> = {
  int1: { label: "Home INT 1 — Current", desc: "Existing design: circular quick actions + section cards" },
  bhim: { label: "Home INT 2 — BHIM Style", desc: "Dark glass cards, bank balance card, utilities, bottom nav" },
  pop: { label: "Home INT 3 — POP Style", desc: "Premium dark, promo carousel, Everything UPI, big promo cards" },
  int2: { label: "Home INT 4 — Modern Cards", desc: "Balance card, 2×2 action cards, scrollable travel" },
  int3: { label: "Home INT 5 — Minimal", desc: "Thin outlined rows, dividers, lots of whitespace" },
  int4: { label: "Home INT 6 — Compact Finance", desc: "Dense dashboard, tight spacing, small cards" },
  int5: { label: "Home INT 7 — Premium", desc: "Rounded hero, gradient tiles, soft shadows" },
  int6: { label: "Home INT 8 — List Dashboard", desc: "Quick pay card + descriptive list rows" },
};

const base: HomeIntStyle = {
  primary: "",
  secondary: "",
  background: "",
  text: "",
  card: "",
  accent: "",
  icon: "",
  iconBg: "",
  border: "",
  headerSpacing: 16,
  cardSpacing: 12,
  sectionSpacing: 20,
  fontScale: 1,
  iconSize: 22,
  radius: 20,
  quickActionSize: 56,
  bannerHeight: 96,
  buttonStyle: "pill",
  bottomNav: "none",
  qrPosition: "center",
  qrSize: 60,
  bannerImages: "",
  bannerText: "",
};

export const DEFAULT_HOME_INT: HomeIntConfig = {
  active: "int1",
  presets: {
    int1: { ...base },
    bhim: {
      ...base,
      primary: "#f97316",
      secondary: "#22c55e",
      background: "#08090c",
      text: "#f8fafc",
      card: "#14161b",
      accent: "#f97316",
      icon: "#f8fafc",
      iconBg: "#1f2229",
      border: "#262a33",
      radius: 22,
      cardSpacing: 12,
      sectionSpacing: 18,
      iconSize: 22,
      quickActionSize: 50,
      bannerHeight: 92,
      bottomNav: "bar",
      qrPosition: "center",
      qrSize: 58,
      bannerText: "Pay bills before due date and earn rewards",
    },
    pop: {
      ...base,
      primary: "#a855f7",
      secondary: "#22d3ee",
      background: "#05050a",
      text: "#f5f3ff",
      card: "#121022",
      accent: "#c084fc",
      icon: "#f5f3ff",
      iconBg: "#1c1836",
      border: "#2a2350",
      radius: 26,
      cardSpacing: 12,
      sectionSpacing: 22,
      iconSize: 20,
      quickActionSize: 46,
      bannerHeight: 140,
      bottomNav: "floating",
      qrPosition: "right",
      qrSize: 56,
      bannerText: "Everything UPI, one premium app",
    },
    int2: { ...base, radius: 24, cardSpacing: 12, quickActionSize: 48, sectionSpacing: 20 },
    int3: { ...base, radius: 14, cardSpacing: 10, sectionSpacing: 28, iconSize: 20, quickActionSize: 44 },
    int4: { ...base, radius: 12, cardSpacing: 8, sectionSpacing: 14, fontScale: 0.94, iconSize: 18, quickActionSize: 40 },
    int5: { ...base, radius: 28, cardSpacing: 14, sectionSpacing: 24, iconSize: 24, quickActionSize: 60, bannerHeight: 120 },
    int6: { ...base, radius: 18, cardSpacing: 10, sectionSpacing: 18, iconSize: 20, quickActionSize: 44 },
  },
};

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}
function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}
function pick<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

function normStyle(input: Partial<HomeIntStyle> | undefined, def: HomeIntStyle): HomeIntStyle {
  if (!input) return { ...def };
  return {
    primary: str(input.primary) || def.primary,
    secondary: str(input.secondary) || def.secondary,
    background: str(input.background) || def.background,
    text: str(input.text) || def.text,
    card: str(input.card) || def.card,
    accent: str(input.accent) || def.accent,
    icon: str(input.icon) || def.icon,
    iconBg: str(input.iconBg) || def.iconBg,
    border: str(input.border) || def.border,
    headerSpacing: num(input.headerSpacing, def.headerSpacing),
    cardSpacing: num(input.cardSpacing, def.cardSpacing),
    sectionSpacing: num(input.sectionSpacing, def.sectionSpacing),
    fontScale: num(input.fontScale, def.fontScale),
    iconSize: num(input.iconSize, def.iconSize),
    radius: num(input.radius, def.radius),
    quickActionSize: num(input.quickActionSize, def.quickActionSize),
    bannerHeight: num(input.bannerHeight, def.bannerHeight),
    buttonStyle: pick(input.buttonStyle, ["pill", "rounded", "square"] as const, def.buttonStyle),
    bottomNav: pick(input.bottomNav, ["none", "bar", "floating"] as const, def.bottomNav),
    qrPosition: pick(input.qrPosition, ["center", "left", "right", "hidden"] as const, def.qrPosition),
    qrSize: num(input.qrSize, def.qrSize),
    bannerImages: str(input.bannerImages),
    bannerText: typeof input.bannerText === "string" ? input.bannerText : def.bannerText,
  };
}

export function normalizeHomeInt(input: Partial<HomeIntConfig> | null | undefined): HomeIntConfig {
  if (!input) return DEFAULT_HOME_INT;
  const active = HOME_INT_KEYS.includes(input.active as HomeIntKey)
    ? (input.active as HomeIntKey)
    : DEFAULT_HOME_INT.active;
  const presets = {} as Record<HomeIntKey, HomeIntStyle>;
  for (const k of HOME_INT_KEYS) {
    presets[k] = normStyle(input.presets?.[k], DEFAULT_HOME_INT.presets[k]);
  }
  return { active, presets };
}

/** Split the comma/newline separated banner image list. */
export function bannerImageList(raw: string): string[] {
  return raw
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Style knob to CSS custom properties consumed by the home layouts. */
export function homeIntVars(st: HomeIntStyle): React.CSSProperties {
  return {
    "--h-primary": st.primary || "var(--primary)",
    "--h-secondary": st.secondary || "var(--bank)",
    "--h-bg": st.background || "var(--background)",
    "--h-text": st.text || "var(--foreground)",
    "--h-card": st.card || "var(--card)",
    "--h-accent": st.accent || st.primary || "var(--primary)",
    "--h-icon": st.icon || st.primary || "var(--primary)",
    "--h-icon-bg": st.iconBg || "color-mix(in oklab, var(--h-primary) 14%, transparent)",
    "--h-border": st.border || "var(--border)",
    "--h-gap": `${st.cardSpacing}px`,
    "--h-section": `${st.sectionSpacing}px`,
    "--h-radius": `${st.radius}px`,
    "--h-icon-size": `${st.iconSize}px`,
    "--h-qa": `${st.quickActionSize}px`,
    "--h-banner": `${st.bannerHeight}px`,
    "--h-header-space": `${st.headerSpacing}px`,
    "--h-qr": `${st.qrSize}px`,
    "--h-btn-radius": st.buttonStyle === "pill" ? "999px" : st.buttonStyle === "rounded" ? "14px" : "4px",
    "--h-fs": st.fontScale,
    fontSize: `calc(1rem * ${st.fontScale})`,
    background: "var(--h-bg)",
    color: "var(--h-text)",
  } as React.CSSProperties;
}
