// Unit tests for the pure challenge rules (no Firestore).
// Run: cd server/functions && npm test
import {describe, it} from "node:test";
import assert from "node:assert/strict";
import {
  applyDailyLog,
  applyStreakEvent,
  DAILY_HABIT_POINTS_CAP,
  classifyStreakChange,
  parseChallenge,
  parseProgress,
} from "../lib/services/challenges.js";

const challenge = (overrides = {}) => ({
  type: "checkins",
  target: 3,
  points: 30,
  pointsPerDay: 0,
  category: null,
  startDay: 100,
  endDay: 110,
  active: true,
  ...overrides,
});
const fresh = {progress: 0, status: "active", lastCountedDay: null,
  joinedAtMs: 1000};
const checkIn = (day) => ({kind: "checkIn", day});

describe("classifyStreakChange", () => {
  it("detects a check-in on a later day", () => {
    assert.deepEqual(
      classifyStreakChange(
        {currentDays: 4, lastCheckInDay: 100},
        {currentDays: 5, lastCheckInDay: 101},
      ),
      checkIn(101),
    );
  });

  it("detects the very first check-in (doc created)", () => {
    assert.deepEqual(
      classifyStreakChange(undefined, {currentDays: 1, lastCheckInDay: 100}),
      checkIn(100),
    );
  });

  it("detects a reset", () => {
    assert.deepEqual(
      classifyStreakChange(
        {currentDays: 8, lastCheckInDay: 100},
        {currentDays: 0, lastCheckInDay: null},
      ),
      {kind: "reset"},
    );
  });

  it("ignores deletes, no-ops and same-day rewrites", () => {
    assert.equal(classifyStreakChange({currentDays: 3}, undefined), null);
    const same = {currentDays: 3, lastCheckInDay: 100};
    assert.equal(classifyStreakChange(same, same), null);
    assert.equal(
      classifyStreakChange(same, {currentDays: 4, lastCheckInDay: 100}),
      null,
    );
    assert.equal(classifyStreakChange({currentDays: 0}, {currentDays: 0}),
      null);
  });
});

describe("parseChallenge", () => {
  it("accepts a well-formed challenge", () => {
    assert.deepEqual(parseChallenge(challenge()), challenge());
  });

  it("rejects malformed or oversized challenges", () => {
    assert.equal(parseChallenge(undefined), null);
    assert.equal(parseChallenge(challenge({type: "selfReport"})), null);
    assert.equal(parseChallenge(challenge({target: 0})), null);
    assert.equal(parseChallenge(challenge({target: 1.5})), null);
    assert.equal(parseChallenge(challenge({points: 1e6})), null);
    assert.equal(parseChallenge(challenge({endDay: 99})), null);
  });

  it("parses daily habits and validates points per day", () => {
    const daily = challenge({type: "daily", pointsPerDay: 5,
      category: "reading"});
    assert.deepEqual(parseChallenge(daily), daily);
    assert.equal(
      parseChallenge({...daily, category: "gaming"}).category, "other");
    assert.equal(parseChallenge({...daily, pointsPerDay: 0}), null);
    assert.equal(parseChallenge({...daily, pointsPerDay: 21}), null);
    assert.equal(parseChallenge({...daily, pointsPerDay: undefined}), null);
    // Streak challenges never carry per-day points.
    assert.equal(
      parseChallenge(challenge({pointsPerDay: 20})).pointsPerDay, 0);
  });
});

describe("parseProgress", () => {
  it("treats a freshly joined doc as active with no progress", () => {
    assert.deepEqual(parseProgress({joinedAt: {toMillis: () => 42}}), {
      progress: 0, status: "active", lastCountedDay: null, joinedAtMs: 42,
    });
  });
});

describe("applyStreakEvent", () => {
  it("counts check-ins and pays out once the target is reached", () => {
    let state = fresh;
    const awards = [];
    for (const day of [101, 102, 103]) {
      const out = applyStreakEvent(state, challenge(), checkIn(day), 2000);
      assert.equal(out.changed, true);
      awards.push(out.award);
      state = out.next;
    }
    assert.deepEqual(awards, [0, 0, 30]);
    assert.equal(state.status, "completed");
    assert.equal(state.progress, 3);
  });

  it("is idempotent for a repeated delivery of the same day", () => {
    const once = applyStreakEvent(fresh, challenge(), checkIn(101), 2000);
    const twice = applyStreakEvent(once.next, challenge(), checkIn(101), 2000);
    assert.equal(twice.changed, false);
    assert.equal(twice.next.progress, 1);
  });

  it("ignores check-ins outside the window or before joining", () => {
    assert.equal(
      applyStreakEvent(fresh, challenge(), checkIn(99), 2000).changed, false);
    assert.equal(
      applyStreakEvent(fresh, challenge(), checkIn(111), 2000).changed, false);
    assert.equal(
      applyStreakEvent(fresh, challenge(), checkIn(101), 500).changed, false);
    assert.equal(
      applyStreakEvent(fresh, challenge({active: false}), checkIn(101), 2000)
        .changed,
      false,
    );
  });

  it("restarts a clean run on relapse but keeps check-in counts", () => {
    const started = {...fresh, progress: 2, lastCountedDay: 102};
    const clean = applyStreakEvent(
      started, challenge({type: "cleanRun"}), {kind: "reset"}, 2000);
    assert.equal(clean.changed, true);
    assert.equal(clean.next.progress, 0);
    assert.equal(clean.next.lastCountedDay, 102);

    const counts = applyStreakEvent(
      started, challenge(), {kind: "reset"}, 2000);
    assert.equal(counts.changed, false);
  });

  it("never changes a completed challenge", () => {
    const done = {...fresh, progress: 3, status: "completed"};
    assert.equal(
      applyStreakEvent(done, challenge(), checkIn(104), 2000).changed, false);
    assert.equal(
      applyStreakEvent(done, challenge({type: "cleanRun"}), {kind: "reset"},
        2000).changed,
      false,
    );
  });
});

describe("applyDailyLog", () => {
  const daily = challenge({type: "daily", pointsPerDay: 5, target: 3,
    points: 20, category: "exercise"});
  const log = (state, day, opts = {}) => applyDailyLog(
    state, daily, day, opts.utcToday ?? day, opts.claimed ?? false,
    opts.earned ?? 0);

  it("pays points per day and a bonus on the last day", () => {
    let state = fresh;
    const paid = [];
    for (const day of [101, 102, 103]) {
      const out = log(state, day);
      paid.push([out.award, out.bonus]);
      state = out.next;
    }
    assert.deepEqual(paid, [[5, 0], [5, 0], [5, 20]]);
    assert.equal(state.status, "completed");
    assert.equal(log(state, 104), "completed");
  });

  it("allows one claim per day, even after leaving and rejoining", () => {
    const once = log(fresh, 101);
    assert.equal(log(once.next, 101), "already-logged");
    assert.equal(log(fresh, 101, {claimed: true}), "already-logged");
  });

  it("only accepts today in some time zone, inside the window", () => {
    assert.notEqual(typeof log(fresh, 101, {utcToday: 102}), "string");
    assert.equal(log(fresh, 101, {utcToday: 103}), "out-of-window");
    assert.equal(log(fresh, 99, {utcToday: 99}), "out-of-window");
    assert.equal(log(fresh, 111, {utcToday: 111}), "out-of-window");
  });

  it("caps habit points per day across challenges", () => {
    const near = log(fresh, 101, {earned: DAILY_HABIT_POINTS_CAP - 2});
    assert.equal(near.award, 2);
    assert.equal(
      log(fresh, 101, {earned: DAILY_HABIT_POINTS_CAP}), "daily-cap");
  });

  it("rejects non-daily and inactive challenges", () => {
    assert.equal(
      applyDailyLog(fresh, challenge(), 101, 101, false, 0), "not-daily");
    assert.equal(
      applyDailyLog(fresh, {...daily, active: false}, 101, 101, false, 0),
      "inactive");
  });

  it("is ignored by the streak trigger", () => {
    assert.equal(
      applyStreakEvent(fresh, daily, checkIn(101), 2000).changed, false);
  });
});
