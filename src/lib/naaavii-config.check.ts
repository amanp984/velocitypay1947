import assert from "node:assert/strict";
import {
  DEFAULT_NAAAVII_CONFIG,
  normalizeNaaaviiConfig,
  DEFAULT_PURE_PHONE_STYLE_CONFIG,
  normalizePurePhoneStyleConfig,
  UI_PRESETS,
} from "./app-settings";

assert.equal(UI_PRESETS.naaavii?.label, "NAAAVII");
assert.equal(DEFAULT_NAAAVII_CONFIG.primary, "#11834f");
assert.equal(normalizeNaaaviiConfig({ primary: "#176e43" }).primary, "#176e43");
assert.equal(normalizeNaaaviiConfig({ fontKey: "unknown-font" }).fontKey, "manrope");
assert.equal(normalizeNaaaviiConfig({ bottomNavStyle: "icons" }).bottomNavStyle, "icons");

console.info("NAAAVII configuration checks passed.");

assert.equal(UI_PRESETS["pure-phone-style"]?.label, "PURE PHONE-STYLE");
assert.equal(DEFAULT_PURE_PHONE_STYLE_CONFIG.accentColor, "#6739a6");
assert.equal(normalizePurePhoneStyleConfig({ accentColor: "not-a-color" }).accentColor, "#6739a6");
assert.equal(normalizePurePhoneStyleConfig({ fontKey: "unknown-font" }).fontKey, "roboto");
assert.equal(normalizePurePhoneStyleConfig({ density: "compact" }).density, "compact");
assert.equal(normalizePurePhoneStyleConfig({ promoBanners: false }).promoBanners, false);
console.info("PURE PHONE-STYLE configuration checks passed.");