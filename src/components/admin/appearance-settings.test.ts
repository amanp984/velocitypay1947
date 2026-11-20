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
});