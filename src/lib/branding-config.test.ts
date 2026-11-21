import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildBrandingSettingsPatch, DEFAULT_BRANDING_CONFIG, normalizeBrandingConfig } from "@/lib/app-settings";

describe("branding setting safety and bounds", () => {
  it("clamps logo size and position to the editor limits", () => {
    const branding = normalizeBrandingConfig({
      ...DEFAULT_BRANDING_CONFIG,
      logoSize: 150,
      logoX: -20,
      nameY: 140,
    });

    assert.equal(branding.logoSize, 96);
    assert.equal(branding.logoX, 0);
    assert.equal(branding.nameY, 100);
  });

  it("rejects unapproved asset paths and invalid colors", () => {
    const branding = normalizeBrandingConfig({
      ...DEFAULT_BRANDING_CONFIG,
      logoPath: "other/private.png",
      faviconPath: "branding/../../private.png",
      brandColor: "url(javascript:alert(1))",
      headerBackground: "#12345g",
    });

    assert.equal(branding.logoPath, "");
    assert.equal(branding.faviconPath, "");
    assert.equal(branding.brandColor, "");
    assert.equal(branding.headerBackground, "");
  });

  it("persists only shared branding fields, not interface or transaction settings", () => {
    const patch = buildBrandingSettingsPatch({
      appName: "  ExamplePay  ",
      appLogoUrl: "signed-logo-url",
      branding: { ...DEFAULT_BRANDING_CONFIG, tagline: "Payments, clearly." },
    });

    assert.equal(patch.core.receipt_bank_name, "ExamplePay");
    assert.equal(patch.extras.appName, "ExamplePay");
    assert.equal(patch.extras.appLogoUrl, "signed-logo-url");
    assert.deepEqual(Object.keys(patch.extras).sort(), ["appLogoUrl", "appName", "branding", "footerName"]);
    assert.equal("transactionInterface" in patch.extras, false);
    assert.equal("phonePeConfig" in patch.extras, false);
  });
});