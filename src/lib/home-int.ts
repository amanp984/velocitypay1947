/**
 * HOME INT — Home Screen interface presets.
 *
 * Six presentation-only presets (INT 1 = the current design) plus per-preset
 * style knobs. All six presets consume the exact same HomeConfig data
 * (groups, items, labels, icons, order, visibility) — this file only carries
 * which preset is active and how each one is styled.
 */

export type HomeIntKey = "int1" | "int2" | "int3" | "int4" | "int5" | "int6";

export type HomeIntStyle = {
  /** Colors — empty string means "inherit the app theme token". */
  primary: string;
  secondary: string;
  background: string;
  text: string;
  card: string;
  accent: string;
  icon: string;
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
};

export type HomeIntConfig = {
  active: HomeIntKey;
  presets: Record<HomeIntKey, HomeIntStyle>;
};

export const HOME_INT_KEYS: HomeIntKey[] = ["int1", "int2", "int3", "int4", "int5", "int6"];

export const HOME_INT_META: Record<HomeIntKey, { label: string; desc: string }> = {
  int1: { label: "INT 1 — Current", desc: "Existing design: circular quick actions + section cards" },
  int2: { label: "INT 2 — Modern Cards", desc: "Balance card, 2×2 action cards, scrollable travel" },
  int3: { label: "INT 3 — Minimal", desc: "Thin outlined rows, dividers, lots of whitespace" },
  int4: { label: "INT 4 — Compact Finance", desc: "Dense dashboard, tight spacing, small cards" },
  int5: { label: "INT 5 — Premium", desc: "Rounded hero, gradient tiles, soft shadows" },
  int6: { label: "INT 6 — List Dashboard", desc: "Quick pay card + descriptive list rows" },
};

const base: HomeIntStyle = {
  primary: "",
  secondary: "",
  background: "",
  text: "",
  card: "",
  accent: "",
  icon: "",
  border: "",
  headerSpacing: 16,
  cardSpacing: 12,
  sectionSpacing: 20,
  fontScale: 1,
  iconSize: 22,
  radius: 20,
  quickActionSize: 56,
  bannerHeight: 96,
};

export const DEFAULT_HOME_INT: HomeIntConfig = {
  active: "int1",
  presets: {
    int1: { ...base },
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

function normStyle(input: Partial<HomeIntStyle> | undefined, def: HomeIntStyle): HomeIntStyle {
  if (!input) return { ...def };
  return {
    primary: str(input.primary),
    secondary: str(input.secondary),
    background: str(input.background),
    text: str(input.text),
    card: str(input.card),
    accent: str(input.accent),
    icon: str(input.icon),
    border: str(input.border),
    headerSpacing: num(input.headerSpacing, def.headerSpacing),
    cardSpacing: num(input.cardSpacing, def.cardSpacing),
    sectionSpacing: num(input.sectionSpacing, def.sectionSpacing),
    fontScale: num(input.fontScale, def.fontScale),
    iconSize: num(input.iconSize, def.iconSize),
    radius: num(input.radius, def.radius),
    quickActionSize: num(input.quickActionSize, def.quickActionSize),
    bannerHeight: num(input.bannerHeight, def.bannerHeight),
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
    "--h-border": st.border || "var(--border)",
    "--h-gap": `${st.cardSpacing}px`,
    "--h-section": `${st.sectionSpacing}px`,
    "--h-radius": `${st.radius}px`,
    "--h-icon-size": `${st.iconSize}px`,
    "--h-qa": `${st.quickActionSize}px`,
    "--h-banner": `${st.bannerHeight}px`,
    "--h-header-space": `${st.headerSpacing}px`,
    "--h-fs": st.fontScale,
    fontSize: `calc(1rem * ${st.fontScale})`,
    background: "var(--h-bg)",
    color: "var(--h-text)",
  } as React.CSSProperties;
}
