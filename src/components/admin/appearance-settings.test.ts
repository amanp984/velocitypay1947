import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_HOME_VIDEO_HEADER_CONFIG, getSettings, normalizeHomeVideoHeaderConfig, resolveThemeMode, type HomeVideoHeaderConfig, type NightModeSchedule } from "@/lib/app-settings";
import { splitForSave } from "./AppearanceManager";

describe("independent saved appearance and transaction settings", () => {
  it("saves Dark and Deep Purple without replacing sibling settings", () => {
    const baseline = getSettings();
    const patch = splitForSave({ ...baseline, themeMode: "dark", accent: "purple" }, baseline);

    assert.deepEqual(patch.core, { theme_mode: "dark", accent: "purple" });
    assert.deepEqual(patch.extras, {});
  });

  it("persists System Default and the optional Asia/Kolkata night schedule", () => {
    const baseline = getSettings();
    const schedule: NightModeSchedule = {
      ...baseline.nightModeSchedule,
      enabled: true,
      startTime: "21:30",
      endTime: "06:15",
    };
    const patch = splitForSave({ ...baseline, themeMode: "system", nightModeSchedule: schedule }, baseline);

    assert.deepEqual(patch.core, { theme_mode: "system" });
    assert.deepEqual(patch.extras, { nightModeSchedule: schedule });
  });

  it("persists Global UI Scale through only the existing sizeLayout setting", () => {
    const baseline = getSettings();
    const patch = splitForSave({
      ...baseline,
      sizeLayout: { ...baseline.sizeLayout, uiScale: 1.1 },
    }, baseline);

    assert.deepEqual(patch.core, {});
    assert.deepEqual(Object.keys(patch.extras), ["sizeLayout"]);
    assert.equal((patch.extras.sizeLayout as typeof baseline.sizeLayout).uiScale, 1.1);
  });

  it("switches on the Asia/Kolkata schedule across midnight and follows the system when unscheduled", () => {
    const schedule: NightModeSchedule = { enabled: true, startTime: "22:00", endTime: "06:00", timeZone: "Asia/Kolkata" };
    assert.equal(resolveThemeMode("light", schedule, new Date("2027-01-01T16:30:00.000Z"), false), "dark");
    assert.equal(resolveThemeMode("light", schedule, new Date("2027-01-01T20:30:00.000Z"), false), "dark");
    assert.equal(resolveThemeMode("light", schedule, new Date("2027-01-01T06:00:00.000Z"), false), "light");
    assert.equal(resolveThemeMode("system", { ...schedule, enabled: false }, new Date("2027-01-01T12:00:00.000Z"), true), "dark");
    assert.equal(resolveThemeMode("system", { ...schedule, enabled: false }, new Date("2027-01-01T12:00:00.000Z"), false), "light");
  });

  it("persists only Home video storage paths and normalizes responsive crop bounds", () => {
    const baseline = getSettings();
    const videoConfig: HomeVideoHeaderConfig = {
      ...DEFAULT_HOME_VIDEO_HEADER_CONFIG,
      enabled: true,
      videoPath: "branding/home-video-11111111-2222-4333-8444-555555555555.mp4",
      posterPath: "branding/home-video-poster-11111111-2222-4333-8444-555555555555.webp",
    };
    const draft = {
      ...baseline,
      homeVideoHeader: videoConfig,
      homeVideoHeaderVideoUrl: "https://storage.example/signed-video-url",
      homeVideoHeaderPosterUrl: "https://storage.example/signed-poster-url",
    };
    const patch = splitForSave(draft, baseline);

    assert.deepEqual(Object.keys(patch.extras), ["homeVideoHeader"]);
    assert.equal(JSON.stringify(patch.extras).includes("signed-video-url"), false);
    assert.equal(JSON.stringify(patch.extras).includes("signed-poster-url"), false);
    const normalized = normalizeHomeVideoHeaderConfig({ ...videoConfig, mobile: { scale: 9, x: -80, y: 80 } });
    assert.deepEqual(normalized.mobile, { scale: 3, x: -50, y: 50 });
  });

  it("persists the Video Header height, fit, position, and independent responsive crop", () => {
    const baseline = getSettings();
    const videoConfig = normalizeHomeVideoHeaderConfig({
      ...DEFAULT_HOME_VIDEO_HEADER_CONFIG,
      enabled: true,
      height: 320,
      videoFit: "contain",
      videoPosition: "top",
      mobile: { scale: 1.5, x: -12, y: 8 },
      desktop: { scale: 2, x: 16, y: -10 },
    });
    const patch = splitForSave({ ...baseline, homeVideoHeader: videoConfig }, baseline);
    const saved = patch.extras.homeVideoHeader as HomeVideoHeaderConfig;

    assert.deepEqual(Object.keys(patch.extras), ["homeVideoHeader"]);
    assert.equal(saved.height, 320);
    assert.equal(saved.videoFit, "contain");
    assert.equal(saved.videoPosition, "top");
    assert.deepEqual(saved.mobile, { scale: 1.5, x: -12, y: 8 });
    assert.deepEqual(saved.desktop, { scale: 2, x: 16, y: -10 });
  });

  it("moves legacy video crops to the top once and preserves new vertical crop adjustments", () => {
    const legacy = normalizeHomeVideoHeaderConfig({
      version: 1,
      enabled: true,
      mobile: { scale: 1.5, x: 8, y: 30 },
      desktop: { scale: 1.25, x: -4, y: -24 },
    });
    const configured = normalizeHomeVideoHeaderConfig({
      version: 2,
      videoPosition: "center",
      mobile: { scale: 1.5, x: 8, y: 30 },
    });

    assert.equal(legacy.version, 2);
    assert.equal(legacy.videoPosition, "top");
    assert.equal(legacy.mobile.y, 0);
    assert.equal(legacy.desktop.y, 0);
    assert.equal(configured.mobile.y, 30);
  });

  it("keeps Home video media as storage paths and defaults to muted looping playback", () => {
    const config = normalizeHomeVideoHeaderConfig({
      ...DEFAULT_HOME_VIDEO_HEADER_CONFIG,
      videoPath: "data:video/mp4;base64,not-a-storage-path",
      posterPath: "https://example.test/poster.webp",
    });
    assert.equal(config.videoPath, "");
    assert.equal(config.posterPath, "");
    assert.equal(config.autoplay, true);
    assert.equal(config.loop, true);
    assert.equal(config.muted, true);
  });

  it("persists Hide Header Content independently while preserving video playback, crop, and opacity settings", () => {
    const baseline = getSettings();
    const mobile = { scale: 1.75, x: -12, y: 8 };
    const videoConfig = normalizeHomeVideoHeaderConfig({
      ...DEFAULT_HOME_VIDEO_HEADER_CONFIG,
      enabled: true,
      hideHeaderContent: true,
      videoPath: "branding/home-video-11111111-2222-4333-8444-555555555555.mp4",
      videoOpacity: 78,
      overlayOpacity: 24,
      mobile,
    });
    const patch = splitForSave({ ...baseline, homeVideoHeader: videoConfig }, baseline);

    assert.deepEqual(Object.keys(patch.extras), ["homeVideoHeader"]);
    assert.deepEqual(patch.core, {});
    const saved = patch.extras.homeVideoHeader as HomeVideoHeaderConfig;
    assert.equal(saved.hideHeaderContent, true);
    assert.equal(saved.videoOpacity, 78);
    assert.equal(saved.overlayOpacity, 24);
    assert.deepEqual(saved.mobile, mobile);
    const { hideHeaderContent: defaultHidden, ...legacyConfig } = DEFAULT_HOME_VIDEO_HEADER_CONFIG;
    assert.equal(defaultHidden, false);
    assert.equal(normalizeHomeVideoHeaderConfig(legacyConfig).hideHeaderContent, false);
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