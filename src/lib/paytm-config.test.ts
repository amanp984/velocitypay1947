import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PAYTM_CONFIG, getPaytmScreenLayers, isRequiredPaytmDisclosure, normalizePaytmConfig, PAYTM_DESIGNER_SECTION_IDS, PAYTM_SCREEN_IDS, translatePaytmLayerGroup, type PaytmConfig } from "./paytm-config";

describe("PAYTM configuration isolation and normalization", () => {
  it("provides a separate editable screen for every requested designer screen", () => {
    const config = normalizePaytmConfig();
    assert.equal(PAYTM_SCREEN_IDS.length, 17);
    assert.equal(PAYTM_DESIGNER_SECTION_IDS.length, 19);
    assert.ok(config.screens.home.length > 0);
    assert.ok(config.screens.profile.length > 0);
    assert.ok(config.screens["pay-anyone"].length > 0);
    assert.ok(config.screens["scan-qr"].length > 0);
    assert.ok(config.screens["bank-transfer"].length > 0);
    assert.ok(config.screens["add-bank"].length > 0);
    assert.ok(config.screens["account-management"].length > 0);
    assert.ok(config.screens["payment-confirmation"].length > 0);
    assert.ok(config.screens["payment-amount"].length > 0);
    assert.ok(config.screens["payment-pin"].length > 0);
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
    assert.equal(DEFAULT_PAYTM_CONFIG.screens.home[1]?.x, 18);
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

  it("moves grouped layers together while independent and locked layers stay put", () => {
    const layers = DEFAULT_PAYTM_CONFIG.screens.home.map((layer) => ({
      ...layer,
      ...(layer.id === "home.appName" || layer.id === "home.logo" ? { groupId: "brand-row" } : {}),
      ...(layer.id === "home.notice" ? { groupId: "brand-row" } : {}),
    }));
    const moved = translatePaytmLayerGroup(layers, "home.appName", 4, 3);
    const movedName = moved.find((layer) => layer.id === "home.appName");
    const movedLogo = moved.find((layer) => layer.id === "home.logo");
    const unchangedNotice = moved.find((layer) => layer.id === "home.notice");
    const unchangedProfile = moved.find((layer) => layer.id === "home.profile");
    const originalName = DEFAULT_PAYTM_CONFIG.screens.home.find((layer) => layer.id === "home.appName");
    const originalLogo = DEFAULT_PAYTM_CONFIG.screens.home.find((layer) => layer.id === "home.logo");
    assert.ok(originalName);
    assert.ok(originalLogo);

    assert.equal(movedName?.x, originalName.x + 4);
    assert.equal(movedLogo?.x, originalLogo.x + 4);
    assert.equal(unchangedNotice?.x, DEFAULT_PAYTM_CONFIG.screens.home.find((layer) => layer.id === "home.notice")?.x);
    assert.equal(unchangedProfile?.x, DEFAULT_PAYTM_CONFIG.screens.home.find((layer) => layer.id === "home.profile")?.x);
  });

  it("normalizes independent layer rotation and group identifiers", () => {
    const baseHome = DEFAULT_PAYTM_CONFIG.screens.home;
    const input = {
      ...DEFAULT_PAYTM_CONFIG,
      screens: { ...DEFAULT_PAYTM_CONFIG.screens, home: baseHome.map((layer) => layer.id === "home.appName" ? { ...layer, rotation: 38, groupId: "brand row!" } : layer) },
    } as unknown as Partial<PaytmConfig>;
    const normalized = normalizePaytmConfig(input).screens.home.find((layer) => layer.id === "home.appName");
    assert.equal(normalized?.rotation, 38);
    assert.equal(normalized?.groupId, "brandrow");
  });

  it("keeps per-layer borders and shadows within the supported control ranges", () => {
    const home = DEFAULT_PAYTM_CONFIG.screens.home.map((layer) => layer.id === "home.appName" ? { ...layer, borderWidth: 99, shadow: "strong" as const } : layer);
    const normalized = normalizePaytmConfig({ ...DEFAULT_PAYTM_CONFIG, screens: { ...DEFAULT_PAYTM_CONFIG.screens, home } }).screens.home.find((layer) => layer.id === "home.appName");
    assert.equal(normalized?.borderWidth, 8);
    assert.equal(normalized?.shadow, "strong");
  });

  it("preserves editable custom decorations and independent text style", () => {
    const config = {
      ...DEFAULT_PAYTM_CONFIG,
      screens: {
        ...DEFAULT_PAYTM_CONFIG.screens,
        details: [...DEFAULT_PAYTM_CONFIG.screens.details, {
          ...DEFAULT_PAYTM_CONFIG.screens.details[0]!,
          id: "custom.decorative-title",
          label: "Custom title",
          kind: "decoration" as const,
          content: "Extra note",
          width: 30,
          height: 10,
          x: 24,
          y: 33,
          italic: true,
          letterSpacing: 1.5,
          lineHeight: 1.4,
          textWrap: "nowrap" as const,
        }],
      },
    };
    const normalized = normalizePaytmConfig(config);
    const decoration = normalized.screens.details.find((layer) => layer.id === "custom.decorative-title");
    assert.ok(decoration);
    assert.equal(decoration.kind, "decoration");
    assert.equal(decoration.x, 24);
    assert.equal(decoration.italic, true);
    assert.equal(decoration.letterSpacing, 1.5);
    assert.equal(decoration.lineHeight, 1.4);
    assert.equal(decoration.textWrap, "nowrap");
  });
});