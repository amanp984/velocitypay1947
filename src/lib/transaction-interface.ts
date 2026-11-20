import type { TrxnIntPresetKey } from "./trxn-int";

export const TRANSACTION_INTERFACE_PRESETS = [
  { key: "trxn-int", label: "Use selected TRXN INT layout" },
  { key: "classic", label: "CLASSIC" },
  { key: "modern", label: "MODERN" },
  { key: "minimal", label: "MINIMAL" },
  { key: "professional", label: "PROFESSIONAL" },
  { key: "signature", label: "SIGNATURE" },
  { key: "premium", label: "PREMIUM" },
  { key: "elegant", label: "ELEGANT" },
  { key: "neo", label: "NEO" },
  { key: "glass", label: "GLASS" },
  { key: "rounded", label: "ROUNDED" },
  { key: "compact", label: "COMPACT" },
  { key: "rock", label: "ROCK" },
  { key: "naaavii", label: "NAAAVII" },
  { key: "pure-phone-style", label: "PURE PHONE-STYLE" },
  { key: "phone-pe", label: "PHONE PE" },
] as const;

export type TransactionInterfaceKey = (typeof TRANSACTION_INTERFACE_PRESETS)[number]["key"];
export const DEFAULT_TRANSACTION_INTERFACE: TransactionInterfaceKey = "trxn-int";

const TRANSACTION_STYLE_BY_INTERFACE: Partial<Record<TransactionInterfaceKey, TrxnIntPresetKey>> = {
  classic: "int7",
  modern: "int5",
  minimal: "int4",
  professional: "int2",
  signature: "int3",
  premium: "int8",
  elegant: "int6",
  neo: "int8",
  glass: "int5",
  rounded: "int5",
  compact: "int1",
  rock: "int4",
};

export type TransactionInterfaceTarget =
  | { kind: "trxn-int"; presetKey: TrxnIntPresetKey }
  | { kind: "phone-pe" }
  | { kind: "naaavii"; purePhoneStyle: boolean };

export function normalizeTransactionInterface(value: unknown): TransactionInterfaceKey {
  return typeof value === "string" && TRANSACTION_INTERFACE_PRESETS.some((preset) => preset.key === value)
    ? (value as TransactionInterfaceKey)
    : DEFAULT_TRANSACTION_INTERFACE;
}

export function transactionStyleKeyForInterface(
  value: TransactionInterfaceKey,
  currentTrxnKey: TrxnIntPresetKey,
): TrxnIntPresetKey | null {
  if (value === "trxn-int") return currentTrxnKey;
  return TRANSACTION_STYLE_BY_INTERFACE[value] ?? null;
}

export function resolveTransactionInterface(
  value: TransactionInterfaceKey,
  currentTrxnKey: TrxnIntPresetKey,
): TransactionInterfaceTarget {
  if (value === "phone-pe") return { kind: "phone-pe" };
  if (value === "naaavii") return { kind: "naaavii", purePhoneStyle: false };
  if (value === "pure-phone-style") return { kind: "naaavii", purePhoneStyle: true };
  return {
    kind: "trxn-int",
    presetKey: transactionStyleKeyForInterface(value, currentTrxnKey) ?? currentTrxnKey,
  };
}