import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { recordDesignerSnapshot, redoDesignerSnapshot, undoDesignerSnapshot } from "./designer-history";

describe("visual designer undo and redo history", () => {
  it("restores an earlier saved-layout draft and can redo it", () => {
    const history = recordDesignerSnapshot({ past: [], future: [] }, "default");
    const undone = undoDesignerSnapshot(history, "edited");
    assert.equal(undone?.value, "default");
    assert.equal(redoDesignerSnapshot(undone?.history ?? history, "default")?.value, "edited");
  });

  it("drops redo steps after a new edit and respects the history limit", () => {
    const history = recordDesignerSnapshot({ past: ["older"], future: ["redo"] }, "current", 1);
    assert.deepEqual(history, { past: ["current"], future: [] });
    assert.equal(undoDesignerSnapshot(history, "changed")?.value, "current");
  });
});