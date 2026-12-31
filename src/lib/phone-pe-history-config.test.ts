import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PHONE_PE_CONFIG, normalizePhonePeConfig } from "./app-settings";

describe("PHONE PE history and details settings", () => {
  it("keeps reference visibility controls enabled by default", () => {
    const config = normalizePhonePeConfig();
    assert.equal(config.history.showHelp, true);
    assert.equal(config.history.showStatements, true);
    assert.equal(config.history.showSearch, true);
    assert.equal(config.history.showFilters, true);
    assert.equal(config.history.showMonthlyTotals, true);
    assert.equal(config.history.showStatus, true);
    assert.equal(config.history.referenceDark, true);
    assert.equal(config.receipt.showSupport, true);
    assert.equal(config.receipt.showSecurityPromo, true);
  });

  it("does not imply fingerprint security is enabled", () => {
    const config = normalizePhonePeConfig();
    assert.equal(config.copy.securityDescription, "Biometric payments are not enabled in this demo. Check your device settings for available security options.");
  });

  it("preserves admin-selected visibility and clamps row spacing", () => {
    const config = normalizePhonePeConfig({
      ...DEFAULT_PHONE_PE_CONFIG,
      history: { ...DEFAULT_PHONE_PE_CONFIG.history, showHelp: false, rowPadding: 100, referenceDark: false },
      receipt: { ...DEFAULT_PHONE_PE_CONFIG.receipt, showSecurityPromo: false },
    });
    assert.equal(config.history.showHelp, false);
    assert.equal(config.history.rowPadding, 36);
    assert.equal(config.history.referenceDark, false);
    assert.equal(config.receipt.showSecurityPromo, false);
  });

  it("retains the complete security disclaimer for the detail screen", () => {
    const copy = "Biometric payments are not enabled in this demo. Check your device settings for available security options.";
    const config = normalizePhonePeConfig({
      ...DEFAULT_PHONE_PE_CONFIG,
      copy: { ...DEFAULT_PHONE_PE_CONFIG.copy, securityDescription: copy },
    });
    assert.equal(config.copy.securityDescription, copy);
  });
});