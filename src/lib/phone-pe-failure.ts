import {
  DEFAULT_TRXN_INT,
  FAILED_TRXN_INT_PRESETS,
  normalizeTrxnInt,
  type FailedPresetKey,
  type FailedTrxnIntPreset,
  type TrxnIntConfig,
} from "./trxn-int";

export const PHONE_PE_FAILURE_LABELS: Record<FailedPresetKey, string> = {
  failed1: "Payment Failed",
  failed2: "Transaction Unsuccessful",
  failed3: "Payment Not Completed",
  failed4: "Transaction Declined",
  failed5: "Processing Failed",
  failed6: "Payment Could Not Be Completed",
};

export type PhonePeFailureConfig = {
  active: FailedPresetKey;
  titles: Record<FailedPresetKey, string>;
  presets: Record<FailedPresetKey, FailedTrxnIntPreset>;
};

export const DEFAULT_PHONE_PE_FAILURE_CONFIG: PhonePeFailureConfig = {
  active: "failed1",
  titles: { ...PHONE_PE_FAILURE_LABELS },
  presets: normalizeTrxnInt(DEFAULT_TRXN_INT).failedPresets,
};

export function normalizePhonePeFailureConfig(
  input?: Partial<PhonePeFailureConfig> | null,
): PhonePeFailureConfig {
  const trxnInput: Partial<TrxnIntConfig> = {};
  if (input?.active) trxnInput.activeFailed = input.active;
  if (input?.presets) trxnInput.failedPresets = input.presets;
  const normalized = normalizeTrxnInt(trxnInput);
  const titles = {} as Record<FailedPresetKey, string>;

  for (const { key } of FAILED_TRXN_INT_PRESETS) {
    const title = input?.titles?.[key];
    titles[key] = typeof title === "string" && title.trim()
      ? title.trim().slice(0, 64)
      : PHONE_PE_FAILURE_LABELS[key];
  }

  return {
    active: normalized.activeFailed,
    titles,
    presets: normalized.failedPresets,
  };
}

export function getPhonePeFailureTitle(
  config: PhonePeFailureConfig,
  status: "success" | "failed" | "incomplete" | "pending" | "processing",
): string | undefined {
  return status === "failed" ? config.titles[config.active] : undefined;
}

export function shouldUsePhonePeFailedReceipt(
  status: "success" | "failed" | "incomplete" | "pending" | "processing",
): boolean {
  return status === "failed";
}

export function shouldUsePhonePeFailure(
  transactionInterfaceEnabled: boolean,
  interfaceKind: string,
  status: "success" | "failed" | "incomplete" | "pending" | "processing",
): boolean {
  return transactionInterfaceEnabled && interfaceKind === "phone-pe" && status !== "success";
}