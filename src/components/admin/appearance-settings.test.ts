import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getSettings } from "@/lib/app-settings";
import { splitForSave } from "./AppearanceManager";

describe("independent saved appearance and transaction settings", () => {
  it("saves Dark and Deep Purple without replacing sibling settings", () => {
    const baseline = getSettings();
    const patch = splitForSave({ ...baseline, themeMode: "dark", accent: "purple" }, baseline);

    assert.deepEqual(patch.core, { theme_mode: "dark", accent: "purple" });
    assert.deepEqual(patch.extras, {});
  });

  it("saves CLASSIC transaction selection without replacing global appearance", () => {
    const baseline = getSettings();
    const patch = splitForSave({
      ...baseline,
      transactionInterface: "classic",
      trxnInt: { ...baseline.trxnInt, active: "int7" },
    }, baseline);

    assert.deepEqual(patch.core, {});
    assert.deepEqual(Object.keys(patch.extras).sort(), ["transactionInterface", "trxnInt"]);
    assert.equal(patch.extras.transactionInterface, "classic");
    assert.equal((patch.extras.trxnInt as typeof baseline.trxnInt).active, "int7");
    assert.equal("uiPreset" in patch.extras, false);
  });

  it("saves PAYTM configuration without replacing PHONE PE configuration", () => {
    const baseline = getSettings();
    const patch = splitForSave({
      ...baseline,
      paytmConfig: { ...baseline.paytmConfig, colors: { ...baseline.paytmConfig.colors, accent: "#2468ac" } },
    }, baseline);

    assert.deepEqual(Object.keys(patch.extras), ["paytmConfig"]);
    assert.equal((patch.extras.paytmConfig as typeof baseline.paytmConfig).colors.accent, "#2468ac");
    assert.equal("phonePeConfig" in patch.extras, false);
    assert.equal("uiPreset" in patch.extras, false);
  });

  it("persists only the PHONE PE powered-by image path, not its temporary signed display URL", () => {
    const baseline = getSettings();
    const path = "branding/phonepe-powered-by-11111111-2222-4333-8444-555555555555.png";
    const draft = {
      ...baseline,
      phonePeConfig: {
        ...baseline.phonePeConfig,
        receipt: { ...baseline.phonePeConfig.receipt, poweredByImagePath: path },
      },
      phonePePoweredByImageUrl: "https://storage.example/signed-preview-url",
    };
    const patch = splitForSave(draft, baseline);

    assert.deepEqual(Object.keys(patch.extras), ["phonePeConfig"]);
    assert.equal((patch.extras.phonePeConfig as typeof baseline.phonePeConfig).receipt.poweredByImagePath, path);
    assert.equal(JSON.stringify(patch.extras).includes("signed-preview-url"), false);
  });

  it("persists PHONE PE Home icon storage paths without saving temporary signed URLs", () => {
    const baseline = getSettings();
    const path = "branding/phonepe-home-icon-11111111-2222-4333-8444-555555555555.png";
    const draft = {
      ...baseline,
      phonePeConfig: {
        ...baseline.phonePeConfig,
        homeIcons: { ...baseline.phonePeConfig.homeIcons, "transfer.mobile": path },
      },
      phonePeHomeIconUrls: {
        ...baseline.phonePeHomeIconUrls,
        "transfer.mobile": "https://storage.example/signed-home-icon-url",
      },
    };
    const patch = splitForSave(draft, baseline);

    assert.deepEqual(Object.keys(patch.extras), ["phonePeConfig"]);
    assert.equal(
      (patch.extras.phonePeConfig as typeof baseline.phonePeConfig).homeIcons["transfer.mobile"],
      path,
    );
    assert.equal(JSON.stringify(patch.extras).includes("signed-home-icon-url"), false);
  });
});