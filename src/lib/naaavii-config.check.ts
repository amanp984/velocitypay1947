import assert from "node:assert/strict";
import {
  DEFAULT_NAAAVII_CONFIG,
  normalizeNaaaviiConfig,
  UI_PRESETS,
} from "./app-settings";

assert.equal(UI_PRESETS.naaavii?.label, "NAAAVII");
assert.equal(DEFAULT_NAAAVII_CONFIG.primary, "#11834f");
assert.equal(normalizeNaaaviiConfig({ primary: "#176e43" }).primary, "#176e43");
assert.equal(normalizeNaaaviiConfig({ fontKey: "unknown-font" }).fontKey, "manrope");
assert.equal(normalizeNaaaviiConfig({ bottomNavStyle: "icons" }).bottomNavStyle, "icons");

console.info("NAAAVII configuration checks passed.");