import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PHONE_PE_EDITOR,
  normalizePhonePeEditor,
  resolvePhonePeEditorElement,
  setPhonePeEditorElement,
} from "./phone-pe-visual-editor";

describe("PHONE PE visual editor layout", () => {
  it("clamps geometry and drops unsafe color values", () => {
    const normalized = normalizePhonePeEditor({
      elements: { home: { "home.hero": { x: 9000, y: -9000, width: 0, fontSize: 200, fontFamily: "invalid-font", color: "url(javascript:alert(1))" } } },
    });
    const hero = normalized.elements.home["home.hero"];
    assert.equal(hero.x, 2000);
    assert.equal(hero.y, -2000);
    assert.equal(hero.width, 1);
    assert.equal(hero.fontSize, 64);
    assert.equal(hero.fontFamily, undefined);
    assert.equal(hero.color, undefined);
  });

  it("keeps supported per-layer font families", () => {
    const normalized = normalizePhonePeEditor({
      elements: { home: { "home.hero": { fontFamily: "roboto" } } },
    });
    assert.equal(normalized.elements.home["home.hero"]?.fontFamily, "roboto");
  });

  it("viewport overrides do not overwrite the shared default layout", () => {
    const mobile = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "home", "home.hero", { x: 24 }, "smallMobile");
    assert.equal(resolvePhonePeEditorElement(mobile, "home", "home.hero").x, undefined);
    assert.equal(resolvePhonePeEditorElement(mobile, "home", "home.hero", "smallMobile").x, 24);
    assert.equal(resolvePhonePeEditorElement(mobile, "home", "home.hero", "desktop").x, undefined);
  });

  it("only registered element ids can be changed", () => {
    const unchanged = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "home", "transactions.amount", { color: "#ff0000" });
    assert.equal(unchanged, DEFAULT_PHONE_PE_EDITOR);
  });
});