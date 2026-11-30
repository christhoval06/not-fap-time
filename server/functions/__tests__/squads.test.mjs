// Unit tests for public squad rules (no Firestore).
// Run: cd server/functions && npm test
import {describe, it} from "node:test";
import assert from "node:assert/strict";
import {
  computeSquadStats,
  MAX_DESCRIPTION,
  parseSprint,
  parseSquadProfile,
  searchTokens,
} from "../lib/services/squads.js";

describe("parseSquadProfile", () => {
  it("accepts preset tags, a focus area and a trimmed description", () => {
    assert.deepEqual(
      parseSquadProfile({
        description: "  Daily   cold plunges ",
        tags: ["coldPlunge", "strict"],
        focusArea: "fitness",
      }),
      {description: "Daily cold plunges", tags: ["coldPlunge", "strict"],
        focusArea: "fitness"},
    );
  });

  it("rejects free-text tags, too many or duplicate tags", () => {
    const base = {description: "", focusArea: "general"};
    assert.equal(parseSquadProfile({...base, tags: ["my phone 555"]}), "tags");
    assert.equal(parseSquadProfile({...base, tags: ["gym", "gym"]}), "tags");
    assert.equal(
      parseSquadProfile({...base,
        tags: ["gym", "running", "reading", "students", "fathers", "strict"]}),
      "tags");
  });

  it("rejects long descriptions and unknown focus areas", () => {
    assert.equal(
      parseSquadProfile({description: "x".repeat(MAX_DESCRIPTION + 1),
        tags: [], focusArea: "general"}),
      "description");
    assert.equal(
      parseSquadProfile({description: "", tags: [], focusArea: "dating"}),
      "focusArea");
  });
});

describe("searchTokens", () => {
  it("indexes name prefixes, tags and the focus area", () => {
    const tokens = searchTokens("The 90-Day Spartans", ["coldPlunge"],
      "fitness");
    for (const token of ["the", "spa", "spartans", "day", "coldplunge",
      "fitness"]) {
      assert.ok(tokens.includes(token), token);
    }
    assert.equal(tokens.includes("sp"), false);
  });
});

describe("parseSprint", () => {
  it("allows 30, 60 and 90 day sprints starting today", () => {
    assert.deepEqual(parseSprint(90, 20787), {startDay: 20787,
      lengthDays: 90});
    assert.equal(parseSprint(45, 20787), null);
    assert.equal(parseSprint("90", 20787), null);
  });
});

describe("computeSquadStats", () => {
  const today = 20787;

  it("hides stats for squads under 3 members", () => {
    assert.equal(computeSquadStats([{currentDays: 5}, {currentDays: 9}],
      today), null);
  });

  it("averages streaks and counts members clean today", () => {
    assert.deepEqual(
      computeSquadStats([
        {currentDays: 30, lastCheckInDay: today},
        {currentDays: 10, lastCheckInDay: today - 1},
        {currentDays: 5, lastCheckInDay: today - 4},
        {currentDays: 0, lastCheckInDay: null},
        undefined,
      ], today),
      {memberCount: 5, avgStreak: 9, cleanTodayPct: 40},
    );
  });
});
