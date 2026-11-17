import { describe, expect, test } from "bun:test";
import {
  DEFAULT_PHONE_PE_EDITOR,
  normalizePhonePeEditor,
  resolvePhonePeEditorElement,
  setPhonePeEditorElement,
} from "./phone-pe-visual-editor";

describe("PHONE PE visual editor layout", () => {
  test("clamps geometry and drops unsafe color values", () => {
    const normalized = normalizePhonePeEditor({
      elements: { home: { "home.hero": { x: 9000, y: -9000, width: 0, fontSize: 200, color: "url(javascript:alert(1))" } } },
    });
    expect(normalized.elements.home["home.hero"]).toMatchObject({ x: 2000, y: -2000, width: 1, fontSize: 64 });
    expect(normalized.elements.home["home.hero"].color).toBeUndefined();
  });

  test("viewport overrides do not overwrite the shared default layout", () => {
    const mobile = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "home", "home.hero", { x: 24 }, "smallMobile");
    expect(resolvePhonePeEditorElement(mobile, "home", "home.hero").x).toBeUndefined();
    expect(resolvePhonePeEditorElement(mobile, "home", "home.hero", "smallMobile").x).toBe(24);
    expect(resolvePhonePeEditorElement(mobile, "home", "home.hero", "desktop").x).toBeUndefined();
  });

  test("only registered element ids can be changed", () => {
    const unchanged = setPhonePeEditorElement(DEFAULT_PHONE_PE_EDITOR, "home", "transactions.amount", { color: "#ff0000" });
    expect(unchanged).toBe(DEFAULT_PHONE_PE_EDITOR);
  });
});