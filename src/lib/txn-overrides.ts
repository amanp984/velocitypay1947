/**
 * Per-transaction UI overrides for the Transaction Details / Receipt screen.
 *
 * These affect only the selected transaction (template preset, receipt
 * theme, receipt accent color, and per-section visibility toggles). They
 * are stored in localStorage so admins can edit an existing transaction
 * without a schema change. Values are merged over the global
 * `detailsConfig` inside the details renderer.
 */
import { useSyncExternalStore } from "react";
import type {
  DetailsConfig,
  DetailsTemplate,
  DetailsSectionKey,
} from "./details-config";

export type TxnOverride = {
  detailsTemplate?: DetailsTemplate;
  successTemplate?: string;
  receiptTheme?: string;
  receiptAccent?: string;
  sections?: Partial<Record<DetailsSectionKey, boolean>>;
  paymentMode?: "UPI" | "Bank Account";
};

const KEY = "upi.txnOverrides.v1";
const isBrowser = typeof window !== "undefined";

let _map: Record<string, TxnOverride> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function load(): Record<string, TxnOverride> {
  if (!isBrowser) return {};
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, TxnOverride>) : {};
  } catch {
    return {};
  }
}
function persist() {
  if (!isBrowser) return;
  localStorage.setItem(KEY, JSON.stringify(_map));
}
if (isBrowser) _map = load();

export function getTxnOverride(id: string): TxnOverride | undefined {
  return _map[id];
}

export function setTxnOverride(id: string, patch: TxnOverride) {
  _map = { ..._map, [id]: { ..._map[id], ...patch } };
  persist();
  emit();
}

export function clearTxnOverride(id: string) {
  const next = { ..._map };
  delete next[id];
  _map = next;
  persist();
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
const EMPTY: Record<string, TxnOverride> = {};
function getSnapshot() {
  return _map;
}
export function useTxnOverrides(): Record<string, TxnOverride> {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

/** Merge an override onto the app-wide details config. */
export function mergeDetailsConfig(
  base: DetailsConfig,
  ov?: TxnOverride,
): DetailsConfig {
  if (!ov) return base;
  return {
    template: ov.detailsTemplate ?? base.template,
    sections: { ...base.sections, ...(ov.sections ?? {}) },
  };
}
