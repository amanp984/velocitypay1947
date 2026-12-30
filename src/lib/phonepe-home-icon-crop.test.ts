import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getPhonePeHomeIconCropGeometry } from "./phonepe-home-icon-crop";

const CROP_SIZE = 192;

describe("PHONE PE Home icon crop geometry", () => {
  it("uses one uniform scale for portrait and landscape images at every zoom", () => {
    for (const [width, height] of [[480, 960], [1200, 600], [256, 256]] as const) {
      for (const zoom of [1, 1.35, 2.4, 3]) {
        const crop = getPhonePeHomeIconCropGeometry(width, height, zoom, { x: 0, y: 0 }, CROP_SIZE);
        assert.ok(crop);
        const widthScale = width * crop.scale / width;
        const heightScale = height * crop.scale / height;
        assert.ok(Math.abs(widthScale - heightScale) < 1e-12);
        assert.ok(Math.abs(crop.sourceSize * crop.scale - CROP_SIZE) < 1e-9);
      }
    }
  });

  it("keeps zoom centred when no drag offset is applied", () => {
    for (const [width, height] of [[480, 960], [1200, 600]] as const) {
      const crop = getPhonePeHomeIconCropGeometry(width, height, 2, { x: 0, y: 0 }, CROP_SIZE);
      assert.ok(crop);
      assert.ok(Math.abs(crop.sourceX + crop.sourceSize / 2 - width / 2) < 1e-9);
      assert.ok(Math.abs(crop.sourceY + crop.sourceSize / 2 - height / 2) < 1e-9);
    }
  });

  it("clamps drag offsets so the square viewport never exposes empty image space", () => {
    const crop = getPhonePeHomeIconCropGeometry(1200, 600, 2, { x: 10_000, y: -10_000 }, CROP_SIZE);
    assert.ok(crop);
    assert.equal(crop.offsetX, crop.maxOffsetX);
    assert.equal(crop.offsetY, -crop.maxOffsetY);
    assert.ok(crop.sourceX >= 0);
    assert.ok(crop.sourceY >= 0);
    assert.ok(crop.sourceX + crop.sourceSize <= 1200);
    assert.ok(crop.sourceY + crop.sourceSize <= 600);
  });

  it("bounds zoom to the crop editor range and rejects invalid dimensions", () => {
    const belowMinimum = getPhonePeHomeIconCropGeometry(400, 800, 0.25, { x: 0, y: 0 }, CROP_SIZE);
    const aboveMaximum = getPhonePeHomeIconCropGeometry(400, 800, 5, { x: 0, y: 0 }, CROP_SIZE);
    assert.ok(belowMinimum);
    assert.ok(aboveMaximum);
    assert.equal(belowMinimum.scale, CROP_SIZE / 400);
    assert.equal(aboveMaximum.scale, CROP_SIZE / 400 * 3);
    assert.equal(getPhonePeHomeIconCropGeometry(0, 800, 1, { x: 0, y: 0 }, CROP_SIZE), null);
    assert.equal(getPhonePeHomeIconCropGeometry(400, Number.NaN, 1, { x: 0, y: 0 }, CROP_SIZE), null);
  });
});