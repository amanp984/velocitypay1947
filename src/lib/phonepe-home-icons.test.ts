import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PHONE_PE_CONFIG, normalizePhonePeConfig } from "./app-settings";
import {
  DEFAULT_PHONE_PE_HOME_ICON_PATHS,
  isAllowedPhonePeHomeIcon,
  normalizePhonePeHomeIconPath,
  normalizePhonePeHomeIconPaths,
  PHONE_PE_HOME_ICON_MAX_BYTES,
  PHONE_PE_HOME_ICON_OPTIONS,
} from "./phonepe-home-icons";

describe("PHONE PE Home service icon assets", () => {
  it("accepts PNG, JPEG, WebP and SVG source files within the upload limit only", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp", "image/svg+xml"]) {
      assert.equal(isAllowedPhonePeHomeIcon({ type, size: 1 }), true);
      assert.equal(isAllowedPhonePeHomeIcon({ type, size: PHONE_PE_HOME_ICON_MAX_BYTES }), true);
      assert.equal(isAllowedPhonePeHomeIcon({ type, size: PHONE_PE_HOME_ICON_MAX_BYTES + 1 }), false);
    }
    assert.equal(isAllowedPhonePeHomeIcon({ type: "image/gif", size: 1 }), false);
    assert.equal(isAllowedPhonePeHomeIcon({ type: "image/png", size: 0 }), false);
    assert.equal(isAllowedPhonePeHomeIcon({ type: "image/svg+xml", size: PHONE_PE_HOME_ICON_MAX_BYTES + 1 }), false);
  });

  it("keeps icon paths scoped to the existing PHONE PE branding folder", () => {
    const path = "branding/phonepe-home-icon-11111111-2222-4333-8444-555555555555.png";
    assert.equal(normalizePhonePeHomeIconPath(path), path);
    assert.equal(normalizePhonePeHomeIconPath("branding/phonepe-powered-by-11111111-2222-4333-8444-555555555555.png"), "");
    assert.equal(normalizePhonePeHomeIconPath("https://example.invalid/icon.png"), "");
    assert.equal(normalizePhonePeHomeIconPath("branding/phonepe-home-icon-11111111-2222-4333-8444-555555555555.svg"), "");
  });

  it("normalizes independent icon paths for every current Home service", () => {
    assert.equal(PHONE_PE_HOME_ICON_OPTIONS.length, 16);
    assert.deepEqual(normalizePhonePeHomeIconPaths(null), DEFAULT_PHONE_PE_HOME_ICON_PATHS);
    const paths = normalizePhonePeHomeIconPaths({
      "transfer.mobile": "branding/phonepe-home-icon-11111111-2222-4333-8444-555555555555.webp",
      "bill.mobile": "https://example.invalid/not-a-storage-path.png",
      unknown: "branding/phonepe-home-icon-11111111-2222-4333-8444-555555555555.png",
    });
    assert.equal(paths["transfer.mobile"], "branding/phonepe-home-icon-11111111-2222-4333-8444-555555555555.webp");
    assert.equal(paths["bill.mobile"], "");
    assert.equal("unknown" in paths, false);
    const config = normalizePhonePeConfig({ ...DEFAULT_PHONE_PE_CONFIG, homeIcons: paths });
    assert.equal(config.homeIcons["transfer.mobile"], paths["transfer.mobile"]);
  });

  it("preserves the uploaded illustration crop shapes for the two icon groups", () => {
    for (const item of PHONE_PE_HOME_ICON_OPTIONS.filter((option) => option.group === "Money Transfers")) {
      assert.equal(item.shape, "circle");
    }
    for (const item of PHONE_PE_HOME_ICON_OPTIONS.filter((option) => option.group === "Recharge & Bills")) {
      assert.equal(item.shape, "rounded-square");
    }
  });
});