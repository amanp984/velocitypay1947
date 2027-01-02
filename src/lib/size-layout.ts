/**
 * Size & Layout model — global, admin-controlled sizing for the whole app.
 *
 * Everything here is presentation only. Resizing happens through responsive
 * variables (root font size, CSS custom properties and numeric style scaling),
 * never `transform: scale()` or browser zoom, so layouts stay correct and
 * touch targets remain usable on every phone.
 */
import { useEffect } from "react";

export type WidthPreset = "compact" | "normal" | "comfortable" | "wide";
export type FontStep = "xs" | "sm" | "md" | "lg" | "xl";
export type SpacingStep = "veryTight" | "tight" | "normal" | "comfortable" | "large";
export type IconStep = "small" | "normal" | "large" | "xl";
export type TxnCardStep = "compact" | "normal" | "large" | "xl";

export type SizeLayoutConfig = {
  uiScale: number;        // 0.85 – 1.15
  width: WidthPreset;
  fontSize: FontStep;
  radius: number;         // 0 – 32 px
  cardSpacing: SpacingStep;
  iconSize: IconStep;
  txnCard: TxnCardStep;
  headerGap: number;      // 0 – 56 px
  receiptScale: number;   // 0.75 – 1.3
  bhScale: number;        // 0.75 – 1.3
  homeScale: number;      // 0.75 – 1.3
};

export const DEFAULT_SIZE_LAYOUT: SizeLayoutConfig = {
  uiScale: 1,
  width: "normal",
  fontSize: "md",
  radius: 16,
  cardSpacing: "normal",
  iconSize: "normal",
  txnCard: "normal",
  headerGap: 16,
  receiptScale: 1,
  bhScale: 1,
  homeScale: 1,
};

export const UI_SCALE_STEPS = [0.75, 0.8, 0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15, 1.2, 1.25, 1.3];
export const GLOBAL_UI_SCALE_STEPS = [0.85, 0.9, 0.95, 1, 1.05, 1.1, 1.15];
export const HEADER_GAP_STEPS = [0, 8, 16, 24, 32, 40, 56];
export const HEADER_GAP_LABELS: Record<number, string> = {
  0: "None",
  8: "Very Small",
  16: "Small",
  24: "Medium",
  32: "Large",
  40: "Extra Large",
  56: "XXL",
};

export const RADIUS_STEPS = [0, 4, 8, 12, 16, 20, 24, 28, 32];

export const WIDTH_PRESETS: Record<WidthPreset, { label: string; pad: number; gap: number }> = {
  compact:     { label: "Compact",     pad: 0.75, gap: 0.85 },
  normal:      { label: "Normal",      pad: 1,    gap: 1 },
  comfortable: { label: "Comfortable", pad: 1.25, gap: 1.15 },
  wide:        { label: "Wide",        pad: 1.5,  gap: 1.3 },
};

export const FONT_STEPS: Record<FontStep, { label: string; base: number }> = {
  xs: { label: "XS", base: 13 },
  sm: { label: "Small", base: 14.5 },
  md: { label: "Medium", base: 16 },
  lg: { label: "Large", base: 17.5 },
  xl: { label: "XL", base: 19 },
};

export const SPACING_STEPS: Record<SpacingStep, { label: string; mult: number }> = {
  veryTight:   { label: "Very Tight",  mult: 0.55 },
  tight:       { label: "Tight",       mult: 0.75 },
  normal:      { label: "Normal",      mult: 1 },
  comfortable: { label: "Comfortable", mult: 1.25 },
  large:       { label: "Large",       mult: 1.5 },
};

export const ICON_STEPS: Record<IconStep, { label: string; mult: number }> = {
  small:  { label: "Small", mult: 0.85 },
  normal: { label: "Normal", mult: 1 },
  large:  { label: "Large", mult: 1.15 },
  xl:     { label: "Extra Large", mult: 1.3 },
};

export const TXN_CARD_STEPS: Record<TxnCardStep, { label: string; mult: number }> = {
  compact: { label: "Compact", mult: 0.85 },
  normal:  { label: "Normal", mult: 1 },
  large:   { label: "Large", mult: 1.15 },
  xl:      { label: "XL", mult: 1.3 },
};

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function normalizeSizeLayout(raw: unknown): SizeLayoutConfig {
  const p = (raw ?? {}) as Partial<SizeLayoutConfig>;
  return {
    uiScale: clamp(Number(p.uiScale) || 1, 0.85, 1.15),
    width: WIDTH_PRESETS[p.width as WidthPreset] ? (p.width as WidthPreset) : "normal",
    fontSize: FONT_STEPS[p.fontSize as FontStep] ? (p.fontSize as FontStep) : "md",
    radius: clamp(typeof p.radius === "number" ? p.radius : 16, 0, 32),
    cardSpacing: SPACING_STEPS[p.cardSpacing as SpacingStep] ? (p.cardSpacing as SpacingStep) : "normal",
    iconSize: ICON_STEPS[p.iconSize as IconStep] ? (p.iconSize as IconStep) : "normal",
    txnCard: TXN_CARD_STEPS[p.txnCard as TxnCardStep] ? (p.txnCard as TxnCardStep) : "normal",
    headerGap: clamp(typeof p.headerGap === "number" ? p.headerGap : 16, 0, 56),
    receiptScale: clamp(Number(p.receiptScale) || 1, 0.75, 1.3),
    bhScale: clamp(Number(p.bhScale) || 1, 0.75, 1.3),
    homeScale: clamp(Number(p.homeScale) || 1, 0.75, 1.3),
  };
}

export function stepGlobalUiScale(current: number, direction: -1 | 1) {
  const safeCurrent = Number.isFinite(current) ? clamp(current, 0.85, 1.15) : 1;
  let nearestIndex = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < GLOBAL_UI_SCALE_STEPS.length; index += 1) {
    const candidate = GLOBAL_UI_SCALE_STEPS[index];
    if (candidate === undefined) continue;
    const distance = Math.abs(candidate - safeCurrent);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  }
  const nextIndex = clamp(nearestIndex + direction, 0, GLOBAL_UI_SCALE_STEPS.length - 1);
  return GLOBAL_UI_SCALE_STEPS[nextIndex] ?? DEFAULT_SIZE_LAYOUT.uiScale;
}

/** Root font size (px) for a screen — rem-based UI scales with this. */
export function rootFontSize(cfg: SizeLayoutConfig, screen: 1 | number = 1) {
  return FONT_STEPS[cfg.fontSize].base * cfg.uiScale * screen;
}

/** Push the config into CSS custom properties on <html>. */
export function applySizeLayout(cfg: SizeLayoutConfig) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const textScale = Number(root.style.getPropertyValue("--text-scale-factor")) || 1;
  const screenScale = Number(root.dataset.screenScale) || 1;
  const w = WIDTH_PRESETS[cfg.width];
  const gap = SPACING_STEPS[cfg.cardSpacing].mult * w.gap;

  root.style.fontSize = `${rootFontSize(cfg, screenScale) * textScale}px`;
  root.style.setProperty("--ui-scale", String(cfg.uiScale));
  root.style.setProperty("--screen-pad", `${1.25 * w.pad}rem`);
  root.style.setProperty("--card-gap", `${0.75 * gap}rem`);
  root.style.setProperty("--ui-density", `${1 * gap}rem`);
  root.style.setProperty("--icon-scale", String(ICON_STEPS[cfg.iconSize].mult * cfg.uiScale));
  root.style.setProperty("--txn-scale", String(TXN_CARD_STEPS[cfg.txnCard].mult * cfg.uiScale));
  root.style.setProperty("--header-gap", `${cfg.headerGap * cfg.uiScale}px`);
  root.style.setProperty("--radius", `${cfg.radius * cfg.uiScale}px`);
  root.style.setProperty("--radius-card", `${Math.round(cfg.radius * 1.5 * cfg.uiScale)}px`);
  root.style.setProperty("--radius-button", `${cfg.radius * cfg.uiScale}px`);
  root.dataset.widthPreset = cfg.width;
}

/**
 * Apply a per-screen scale while a screen is mounted (Home / B&H / Receipt).
 * Restores the global value on unmount.
 */
export function useScreenScale(cfg: SizeLayoutConfig, screen: "home" | "bh" | "receipt", enabled = true) {
  const mult =
    screen === "home" ? cfg.homeScale : screen === "bh" ? cfg.bhScale : cfg.receiptScale;
  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;
    const root = document.documentElement;
    const textScale = Number(root.style.getPropertyValue("--text-scale-factor")) || 1;
    root.dataset.screenScale = String(mult);
    root.style.fontSize = `${rootFontSize(cfg, mult) * textScale}px`;
    return () => {
      root.dataset.screenScale = "1";
      root.style.fontSize = `${rootFontSize(cfg) * textScale}px`;
    };
  }, [cfg, mult, enabled]);
}

/** Multiplier for px-based preset styles on a given screen. */
export function screenScale(cfg: SizeLayoutConfig, screen: "home" | "bh" | "receipt") {
  const mult =
    screen === "home" ? cfg.homeScale : screen === "bh" ? cfg.bhScale : cfg.receiptScale;
  return cfg.uiScale * mult;
}

/** Scale every numeric field of a preset style object (all of them are sizes). */
export function scaleStyle<T extends Record<string, unknown>>(style: T, k: number): T {
  if (k === 1) return style;
  const out: Record<string, unknown> = { ...style };
  for (const [key, val] of Object.entries(style)) {
    if (typeof val === "number") out[key] = Math.max(1, Math.round(val * k * 100) / 100);
  }
  return out as T;
}
