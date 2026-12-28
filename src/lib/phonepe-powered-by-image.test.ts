import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PHONE_PE_CONFIG,
  isAllowedPhonePePoweredByImage,
  normalizePhonePeConfig,
  normalizePhonePePoweredByImagePath,
  PHONE_PE_POWERED_BY_IMAGE_MAX_BYTES,
} from "@/lib/app-settings";

const validPath = "branding/phonepe-powered-by-11111111-2222-4333-8444-555555555555.png";

describe("PHONE PE powered-by image validation", () => {
  it("allows PNG, JPEG, and WebP files up to the configured upload limit", () => {
    for (const type of ["image/png", "image/jpeg", "image/webp"]) {
      assert.equal(isAllowedPhonePePoweredByImage({ type, size: 1 }), true);
      assert.equal(isAllowedPhonePePoweredByImage({ type, size: PHONE_PE_POWERED_BY_IMAGE_MAX_BYTES }), true);
      assert.equal(isAllowedPhonePePoweredByImage({ type, size: PHONE_PE_POWERED_BY_IMAGE_MAX_BYTES + 1 }), false);
    }
    assert.equal(isAllowedPhonePePoweredByImage({ type: "image/gif", size: 1 }), false);
    assert.equal(isAllowedPhonePePoweredByImage({ type: "image/png", size: 0 }), false);
  });

  it("keeps only generated PHONE PE image paths inside the existing branding folder", () => {
    assert.equal(normalizePhonePePoweredByImagePath(validPath), validPath);
    assert.equal(normalizePhonePePoweredByImagePath("branding/logo-11111111-2222-4333-8444-555555555555.png"), "");
    assert.equal(normalizePhonePePoweredByImagePath("https://example.invalid/logo.png"), "");
  });

  it("persists the safe image path only in PHONE PE receipt configuration", () => {
    const config = normalizePhonePeConfig({
      ...DEFAULT_PHONE_PE_CONFIG,
      receipt: { ...DEFAULT_PHONE_PE_CONFIG.receipt, poweredByImagePath: validPath },
    });
    assert.equal(config.receipt.poweredByImagePath, validPath);
    assert.equal(normalizePhonePeConfig().receipt.poweredByImagePath, "");
  });
});