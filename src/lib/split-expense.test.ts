import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateEqualSplit } from "./split-expense";

describe("simulated equal expense split", () => {
  it("distributes rounding paise so the shares add back to the original amount", () => {
    const split = calculateEqualSplit(100, 3);
    assert.deepEqual(split, {
      people: 3,
      baseShare: 33.33,
      adjustedShare: 33.34,
      adjustedPeople: 1,
    });
    assert.equal(
      Math.round((split.baseShare * (split.people - split.adjustedPeople) + split.adjustedShare * split.adjustedPeople) * 100),
      10000,
    );
  });

  it("returns the same amount per person when there is no rounding remainder", () => {
    assert.deepEqual(calculateEqualSplit(120, 4), {
      people: 4,
      baseShare: 30,
      adjustedShare: 30,
      adjustedPeople: 0,
    });
  });

  it("rejects invalid amounts and participant counts", () => {
    assert.equal(calculateEqualSplit(0, 2), null);
    assert.equal(calculateEqualSplit(10, 1), null);
    assert.equal(calculateEqualSplit(10, 2.5), null);
    assert.equal(calculateEqualSplit(10, 101), null);
  });
});