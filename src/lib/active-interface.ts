import type { AppSettings } from "./app-settings";

type ActiveInterfaceSettings = Pick<AppSettings, "uiPreset" | "phonePeConfig">;

/** Global customer interface selection takes precedence over transaction-only presets. */
export function isPhonePeGloballyActive(settings: ActiveInterfaceSettings): boolean {
  return settings.uiPreset === "phone-pe" && settings.phonePeConfig.enabled;
}