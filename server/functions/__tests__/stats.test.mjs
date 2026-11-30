// Unit tests for monthly / reliability stats (no Firestore).
// Run: cd server/functions && npm test
import {describe, it} from "node:test";
import assert from "node:assert/strict";
import {
  applyCheckInToStats,
  monthKeyOfDay,
  parseStats,
  RELIABILITY_WINDOW_DAYS,
} from "../lib/services/stats.js";

const empty = {monthKey: null, monthlyGain: 0, recentDays: []};
// 2026-11-30 and 2026-12-01 as epoch days.
const NOV_30 = 20787;
const DEC_1 = 20788;

describe("monthKeyOfDay", () => {
  it("maps epoch days to calendar months", () => {
    assert.equal(monthKeyOfDay(0), "1970-01");
    assert.equal(monthKeyOfDay(NOV_30), "2026-11");
    assert.equal(monthKeyOfDay(DEC_1), "2026-12");
  });
});

describe("parseStats", () => {
  it("treats missing or malformed docs as empty", () => {
    assert.deepEqual(parseStats(undefined), empty);
    assert.deepEqual(
      parseStats({monthKey: "Nov", monthlyGain: 9, recentDays: ["x", 3, 1]}),
      {monthKey: null, monthlyGain: 0, recentDays: [1, 3]},
    );
  });
});

describe("applyCheckInToStats", () => {
  it("counts check-ins within the month and starts over next month", () => {
    let stats = empty;
    for (const day of [NOV_30 - 2, NOV_30 - 1, NOV_30]) {
      stats = applyCheckInToStats(stats, day).next;
    }
    assert.equal(stats.monthKey, "2026-11");
    assert.equal(stats.monthlyGain, 3);

    stats = applyCheckInToStats(stats, DEC_1).next;
    assert.equal(stats.monthKey, "2026-12");
    assert.equal(stats.monthlyGain, 1);
    assert.deepEqual(stats.recentDays,
      [NOV_30 - 2, NOV_30 - 1, NOV_30, DEC_1]);
  });

  it("is idempotent for the same day", () => {
    const once = applyCheckInToStats(empty, NOV_30).next;
    const twice = applyCheckInToStats(once, NOV_30);
    assert.equal(twice.changed, false);
    assert.equal(twice.next.monthlyGain, 1);
  });

  it("keeps only the reliability window", () => {
    const old = {...empty, recentDays: [NOV_30 - 40, NOV_30 - 29, NOV_30 - 1]};
    const {next} = applyCheckInToStats(old, NOV_30);
    assert.deepEqual(next.recentDays, [NOV_30 - 29, NOV_30 - 1, NOV_30]);
    assert.ok(next.recentDays.every((d) => d > NOV_30 - RELIABILITY_WINDOW_DAYS));
  });

  it("does not reset the month for a late check-in from the month before",
    () => {
      const dec = applyCheckInToStats(empty, DEC_1).next;
      const {next, changed} = applyCheckInToStats(dec, NOV_30);
      assert.equal(changed, true);
      assert.equal(next.monthKey, "2026-12");
      assert.equal(next.monthlyGain, 1);
      assert.deepEqual(next.recentDays, [NOV_30, DEC_1]);
    });
});
