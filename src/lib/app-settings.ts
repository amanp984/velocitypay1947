/**
 * Global app settings store (theme + receipt settings).
 * Reads the single `app_settings` row (public), applies the theme to the
 * document, and subscribes to Realtime so admin changes apply instantly.
 */
import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

export type AppSettings = {
  themeMode: "light" | "dark";
  accent: string;
  receiptPoweredBy: string;
  receiptFooter: string;
  receiptBankName: string;
  receiptTheme: string;
  successMessage: string;
};

export const ACCENTS: Record<string, { label: string; primary: string; surface: string }> = {
  blue: { label: "Blue", primary: "oklch(0.42 0.17 264)", surface: "oklch(0.95 0.03 264)" },
  green: { label: "Green", primary: "oklch(0.5 0.13 162)", surface: "oklch(0.95 0.04 162)" },
  purple: { label: "Purple", primary: "oklch(0.48 0.2 300)", surface: "oklch(0.95 0.04 300)" },
  orange: { label: "Orange", primary: "oklch(0.62 0.17 55)", surface: "oklch(0.95 0.05 55)" },
  red: { label: "Red", primary: "oklch(0.55 0.22 25)", surface: "oklch(0.95 0.05 25)" },
};

const DEFAULTS: AppSettings = {
  themeMode: "light",
  accent: "blue",
  receiptPoweredBy: "Powered by UPI",
  receiptFooter: "This is a system generated receipt.",
  receiptBankName: "FreedomPay",
  receiptTheme: "classic",
  successMessage: "Payment Successful",
};

const isBrowser = typeof window !== "undefined";
const CACHE_KEY = "upi.appsettings.v1";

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
    if (raw) _settings = { ...DEFAULTS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    /* ignore */
  }
}

type DBSettings = {
  theme_mode: string;
  accent: string;
  receipt_powered_by: string;
  receipt_footer: string;
  receipt_bank_name: string;
  receipt_theme: string;
  success_message: string;
};

function mapSettings(r: DBSettings): AppSettings {
  return {
    themeMode: r.theme_mode === "dark" ? "dark" : "light",
    accent: r.accent || "blue",
    receiptPoweredBy: r.receipt_powered_by,
    receiptFooter: r.receipt_footer,
    receiptBankName: r.receipt_bank_name,
    receiptTheme: r.receipt_theme,
    successMessage: r.success_message,
  };
}

export function applyTheme(s: AppSettings) {
  if (!isBrowser) return;
  const root = document.documentElement;
  root.classList.toggle("dark", s.themeMode === "dark");
  const accent = ACCENTS[s.accent] ?? ACCENTS.blue;
  root.style.setProperty("--primary", accent.primary);
  root.style.setProperty("--bank", accent.primary);
  root.style.setProperty("--ring", accent.primary);
  root.style.setProperty("--bank-surface", accent.surface);
  root.style.setProperty("--sidebar-primary", accent.primary);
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
  applyTheme(_settings);
  if (_hydrated) return;
  _hydrated = true;
  const { data } = await supabase.from("app_settings").select("*").eq("id", "global").single();
  if (data) setLocal(mapSettings(data as DBSettings));

  supabase
    .channel("app_settings_rt")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "app_settings" },
      (payload) => {
        if (payload.new) setLocal(mapSettings(payload.new as DBSettings));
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
