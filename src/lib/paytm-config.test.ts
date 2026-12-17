import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PAYTM_CONFIG, getPaytmScreenLayers, isRequiredPaytmDisclosure, normalizePaytmConfig, PAYTM_SCREEN_IDS, type PaytmConfig } from "./paytm-config";

describe("PAYTM configuration isolation and normalization", () => {
  it("provides a separate editable screen for every requested designer screen", () => {
    const config = normalizePaytmConfig();
    assert.equal(PAYTM_SCREEN_IDS.length, 13);
    assert.ok(config.screens.home.length > 0);
    assert.ok(config.screens["pay-anyone"].length > 0);
    assert.ok(config.screens["scan-qr"].length > 0);
    assert.ok(config.screens["bank-transfer"].length > 0);
    assert.ok(config.screens["add-bank"].length > 0);
    assert.ok(config.screens["payment-confirmation"].length > 0);
    assert.ok(config.screens.receipt.length > 0);
    assert.equal(Object.keys(config.failurePresets).length, 6);
  });

  it("keeps each failed-payment preset's layers independent", () => {
    const first = getPaytmScreenLayers(DEFAULT_PAYTM_CONFIG, "failed");
    const second = DEFAULT_PAYTM_CONFIG.failurePresets.failed2.layers;
    assert.notEqual(first, second);
    assert.notEqual(first[0], second[0]);
    assert.notEqual(DEFAULT_PAYTM_CONFIG.failurePresets.failed1.layout, DEFAULT_PAYTM_CONFIG.failurePresets.failed2.layout);
  });

  it("normalizes color, element geometry, and unsupported layer routes", () => {
    const baseHome = DEFAULT_PAYTM_CONFIG.screens.home;
    const invalid = {
      ...DEFAULT_PAYTM_CONFIG,
      colors: { ...DEFAULT_PAYTM_CONFIG.colors, accent: "not-a-color" },
      screens: {
        ...DEFAULT_PAYTM_CONFIG.screens,
        home: baseHome.map((layer) => layer.id === "home.appName" ? { ...layer, x: 900, width: 0, to: "/missing-route" } : layer),
      },
    } as unknown as Partial<PaytmConfig>;
    const result = normalizePaytmConfig(invalid);
    const appName = result.screens.home.find((layer) => layer.id === "home.appName");

    assert.equal(result.colors.accent, DEFAULT_PAYTM_CONFIG.colors.accent);
    assert.ok(appName);
    assert.equal(appName.x, 100 - appName.width);
    assert.equal(appName.width, 4);
    assert.equal(appName?.to, undefined);
    assert.equal(DEFAULT_PAYTM_CONFIG.screens.home[1]?.x, 19);
  });

  it("keeps test-payment disclosures visible and locked", () => {
    const altered = {
      ...DEFAULT_PAYTM_CONFIG,
      screens: {
        ...DEFAULT_PAYTM_CONFIG.screens,
        home: DEFAULT_PAYTM_CONFIG.screens.home.map((layer) => layer.id === "home.notice" ? { ...layer, visible: false, locked: false, content: "" } : layer),
      },
    };
    const normalized = normalizePaytmConfig(altered);
    const notice = normalized.screens.home.find((layer) => layer.id === "home.notice");
    assert.ok(notice);
    assert.equal(isRequiredPaytmDisclosure(notice.id), true);
    assert.equal(notice.visible, true);
    assert.equal(notice.locked, true);
    assert.notEqual(notice.content, "");
  });
});