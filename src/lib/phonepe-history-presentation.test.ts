import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getNextPhonePeHistoryTimeUpdateAt,
  getPhonePeHistoryPresentation,
  getPhonePeHistoryTimeDisplay,
} from "./phonepe-history-presentation";

describe("PHONE PE History amount presentation", () => {
  it("uses green for every incoming amount and the normal text color for outgoing amounts", () => {
    assert.deepEqual(getPhonePeHistoryPresentation("sent"), {
      amountTone: "text-foreground",
    });
    assert.deepEqual(getPhonePeHistoryPresentation("received"), {
      amountTone: "text-success",
    });
  });
});

describe("PHONE PE History time display", () => {
  const now = Date.UTC(2026, 11, 30, 12);

  it("uses relative labels under 24 hours and only the local date at 24 hours or later", () => {
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 59_999, now), { kind: "relative", text: "Just now" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 60_000, now), { kind: "relative", text: "1 minute ago" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 35 * 60_000, now), { kind: "relative", text: "35 minutes ago" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 2 * 60 * 60_000, now), { kind: "relative", text: "2 hours ago" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 7 * 60 * 60_000, now), { kind: "relative", text: "7 hours ago" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 17 * 60 * 60_000, now), { kind: "relative", text: "17 hours ago" });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - (23 * 60 + 59) * 60_000, now), { kind: "relative", text: "23 hours ago" });

    const timestamp = now - 24 * 60 * 60_000;
    const date = new Date(timestamp);
    assert.deepEqual(getPhonePeHistoryTimeDisplay(timestamp, now), {
      kind: "absolute",
      date: date.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    });
    assert.deepEqual(getPhonePeHistoryTimeDisplay(now - 48 * 60 * 60_000, now), {
      kind: "absolute",
      date: new Date(now - 48 * 60 * 60_000).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    });
  });

  it("schedules the next label change at exact minute, hour, and 24-hour boundaries", () => {
    const timestamp = now - 35 * 60_000 - 20_000;
    assert.equal(getNextPhonePeHistoryTimeUpdateAt(now, [timestamp]), timestamp + 36 * 60_000);

    const almostDayOld = now - 23 * 60 * 60_000 - 59 * 60_000;
    assert.equal(getNextPhonePeHistoryTimeUpdateAt(now, [almostDayOld]), almostDayOld + 24 * 60 * 60_000);
    assert.equal(getNextPhonePeHistoryTimeUpdateAt(now, [now - 24 * 60 * 60_000]), null);
  });
});