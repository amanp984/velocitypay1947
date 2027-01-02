import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_SIZE_LAYOUT,
  GLOBAL_UI_SCALE_STEPS,
  normalizeSizeLayout,
  rootFontSize,
  stepGlobalUiScale,
} from "./size-layout";

describe("Global UI Scale", () => {
  it("keeps saved scales within the 85%–115% range", () => {
    assert.equal(normalizeSizeLayout({ uiScale: 0.5 }).uiScale, 0.85);
    assert.equal(normalizeSizeLayout({ uiScale: 1.3 }).uiScale, 1.15);
    assert.equal(normalizeSizeLayout({}).uiScale, DEFAULT_SIZE_LAYOUT.uiScale);
  });

  it("steps by five percent and stops at both limits", () => {
    assert.equal(stepGlobalUiScale(1, -1), 0.95);
    assert.equal(stepGlobalUiScale(1, 1), 1.05);
    assert.equal(stepGlobalUiScale(GLOBAL_UI_SCALE_STEPS[0] ?? 0.85, -1), 0.85);
    assert.equal(stepGlobalUiScale(GLOBAL_UI_SCALE_STEPS.at(-1) ?? 1.15, 1), 1.15);
  });

  it("changes rem-based application sizing without changing the layout algorithm", () => {
    const smaller = normalizeSizeLayout({ uiScale: 0.85 });
    const larger = normalizeSizeLayout({ uiScale: 1.15 });

    assert.equal(rootFontSize(smaller), 13.6);
    assert.equal(rootFontSize(larger), 18.4);
    assert.equal(rootFontSize(DEFAULT_SIZE_LAYOUT), 16);
  });
});