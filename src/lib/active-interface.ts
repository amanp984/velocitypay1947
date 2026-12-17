import type { AppSettings } from "./app-settings";

type PhonePeInterfaceSettings = Pick<AppSettings, "uiPreset" | "phonePeConfig">;
type PaytmInterfaceSettings = Pick<AppSettings, "uiPreset">;

/** Global customer interface selection takes precedence over transaction-only presets. */
export function isPhonePeGloballyActive(settings: PhonePeInterfaceSettings): boolean {
  return settings.uiPreset === "phone-pe" && settings.phonePeConfig.enabled;
}

/** PAYTM activation uses the single global selection and its own saved config namespace. */
export function isPaytmGloballyActive(settings: PaytmInterfaceSettings): boolean {
  return settings.uiPreset === "paytm";
}