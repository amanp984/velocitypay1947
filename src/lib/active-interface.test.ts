import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PHONE_PE_CONFIG } from "./app-settings";
import { isPaytmGloballyActive, isPhonePeGloballyActive } from "./active-interface";

describe("global customer interface selection", () => {
  it("activates PHONE PE from the global selection", () => {
    assert.equal(isPhonePeGloballyActive({ uiPreset: "phone-pe", phonePeConfig: DEFAULT_PHONE_PE_CONFIG }), true);
  });

  it("does not activate PHONE PE when another global preset is selected", () => {
    assert.equal(isPhonePeGloballyActive({ uiPreset: "classic", phonePeConfig: DEFAULT_PHONE_PE_CONFIG }), false);
  });

  it("respects the Admin PHONE PE screen enable switch", () => {
    assert.equal(isPhonePeGloballyActive({ uiPreset: "phone-pe", phonePeConfig: { ...DEFAULT_PHONE_PE_CONFIG, enabled: false } }), false);
  });

  it("activates PAYTM only from the global interface selection", () => {
    assert.equal(isPaytmGloballyActive({ uiPreset: "paytm" }), true);
    assert.equal(isPaytmGloballyActive({ uiPreset: "phone-pe" }), false);
  });
});