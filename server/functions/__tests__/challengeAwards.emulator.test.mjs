// Integration test for the award transaction against the Firestore emulator.
// Run: cd server/functions && npm test   (emulators:exec sets
// FIRESTORE_EMULATOR_HOST; the test is skipped without it)
import {after, before, beforeEach, describe, it} from "node:test";
import assert from "node:assert/strict";
import {deleteApp, initializeApp} from "firebase-admin/app";
import {getFirestore, Timestamp} from "firebase-admin/firestore";
import {
  logDailyChallenge,
  processStreakEvent,
} from "../lib/services/challengeAwards.js";

const PROJECT_ID = "demo-notfap";
const UID = "alice123";
const skip = !process.env.FIRESTORE_EMULATOR_HOST &&
  "FIRESTORE_EMULATOR_HOST not set";

describe("processStreakEvent (emulator)", {skip}, () => {
  let app;
  let db;
  const user = () => db.collection("users").doc(UID);
  const read = async (ref) => (await ref.get()).data();

  before(() => {
    app = initializeApp({projectId: PROJECT_ID}, "challenge-awards-test");
    db = getFirestore(app);
  });

  after(() => deleteApp(app));

  beforeEach(async () => {
    await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/` +
        `${PROJECT_ID}/databases/(default)/documents`,
      {method: "DELETE"},
    );
    await db.collection("challenges").doc("three").set({
      title: {en: "Three check-ins"},
      type: "checkins",
      target: 3,
      points: 40,
      startDay: 100,
      endDay: 200,
      active: true,
    });
    await user().collection("challengeProgress").doc("three").set({
      joinedAt: Timestamp.fromMillis(1000),
    });
  });

  it("advances progress and pays out exactly once", async () => {
    await db.collection("leaderboard").doc(UID).set({points: 0});
    await user().collection("points").doc("summary").set({total: 10});

    for (const day of [101, 102]) {
      const res = await processStreakEvent(
        db, UID, {kind: "checkIn", day}, 2000);
      assert.deepEqual(res, {updated: ["three"], awarded: 0});
    }
    const done = await processStreakEvent(
      db, UID, {kind: "checkIn", day: 103}, 2000);
    assert.deepEqual(done, {updated: ["three"], awarded: 40});

    const progress = await read(
      user().collection("challengeProgress").doc("three"));
    assert.equal(progress.progress, 3);
    assert.equal(progress.status, "completed");
    assert.ok(progress.completedAt);
    assert.equal(
      (await read(user().collection("points").doc("summary"))).total, 50);
    assert.equal(
      (await read(user().collection("pointsLedger").doc("three"))).points, 40);
    assert.equal(
      (await read(db.collection("leaderboard").doc(UID))).points, 50);

    // A later check-in (or a re-delivered event) pays nothing more.
    const again = await processStreakEvent(
      db, UID, {kind: "checkIn", day: 104}, 2000);
    assert.deepEqual(again, {updated: [], awarded: 0});
    assert.equal(
      (await read(user().collection("points").doc("summary"))).total, 50);
  });

  it("does not create a leaderboard entry for users who are not on it",
    async () => {
      for (const day of [101, 102, 103]) {
        await processStreakEvent(db, UID, {kind: "checkIn", day}, 2000);
      }
      assert.equal(
        (await db.collection("leaderboard").doc(UID).get()).exists, false);
      assert.equal(
        (await read(user().collection("points").doc("summary"))).total, 40);
    });

  it("does not pay twice if the ledger already has the challenge",
    async () => {
      await user().collection("pointsLedger").doc("three").set({points: 40});
      await user().collection("challengeProgress").doc("three").set({
        joinedAt: Timestamp.fromMillis(1000), progress: 2,
        status: "active", lastCountedDay: 102,
      });
      const res = await processStreakEvent(
        db, UID, {kind: "checkIn", day: 103}, 2000);
      assert.deepEqual(res, {updated: ["three"], awarded: 0});
      assert.equal(
        (await user().collection("points").doc("summary").get()).exists,
        false);
    });

  it("ignores challenges with a malformed definition", async () => {
    await db.collection("challenges").doc("three").update({points: 1e9});
    const res = await processStreakEvent(
      db, UID, {kind: "checkIn", day: 101}, 2000);
    assert.deepEqual(res, {updated: [], awarded: 0});
  });
});

describe("logDailyChallenge (emulator)", {skip}, () => {
  let app;
  let db;
  const DAY = 20787;
  const NOW = DAY * 86_400_000 + 3_600_000;
  const user = () => db.collection("users").doc(UID);
  const read = async (ref) => (await ref.get()).data();
  const habit = (id, extra = {}) => db.collection("challenges").doc(id).set({
    title: {en: id}, type: "daily", category: "reading", pointsPerDay: 15,
    target: 2, points: 25, startDay: DAY - 5, endDay: DAY + 30, active: true,
    ...extra,
  });
  const join = (id) => user().collection("challengeProgress").doc(id)
    .set({joinedAt: Timestamp.fromMillis(1000)});

  before(() => {
    app = initializeApp({projectId: PROJECT_ID}, "daily-habits-test");
    db = getFirestore(app);
  });

  after(() => deleteApp(app));

  beforeEach(async () => {
    await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/` +
        `${PROJECT_ID}/databases/(default)/documents`,
      {method: "DELETE"},
    );
  });

  it("pays per day, then the completion bonus, and syncs the board",
    async () => {
      await habit("read");
      await join("read");
      await db.collection("leaderboard").doc(UID).set({points: 0});

      const first = await logDailyChallenge(db, UID, "read", DAY, NOW);
      assert.deepEqual(first, {awarded: 15, bonus: 0, total: 15,
        progress: 1, status: "active"});
      assert.equal(
        await logDailyChallenge(db, UID, "read", DAY, NOW), "already-logged");

      const second = await logDailyChallenge(
        db, UID, "read", DAY + 1, NOW + 86_400_000);
      assert.deepEqual(second, {awarded: 40, bonus: 25, total: 55,
        progress: 2, status: "completed"});
      assert.equal(
        (await read(db.collection("leaderboard").doc(UID))).points, 55);
      assert.equal(
        (await read(user().collection("pointsLedger").doc("read"))).points,
        25);
    });

  it("rejects claims when not joined or for another day", async () => {
    await habit("read");
    assert.equal(
      await logDailyChallenge(db, UID, "read", DAY, NOW), "not-joined");
    await join("read");
    assert.equal(
      await logDailyChallenge(db, UID, "read", DAY - 3, NOW),
      "out-of-window");
    assert.equal(
      await logDailyChallenge(db, UID, "missing", DAY, NOW), "not-found");
  });

  it("caps habit points per day and survives leave + rejoin", async () => {
    for (const id of ["a", "b", "c"]) {
      await habit(id, {target: 30});
      await join(id);
    }
    const totals = [];
    for (const id of ["a", "b", "c"]) {
      const res = await logDailyChallenge(db, UID, id, DAY, NOW);
      totals.push(typeof res === "string" ? res : res.awarded);
    }
    assert.deepEqual(totals, [15, 15, 10]);
    assert.equal(
      (await read(user().collection("dailyPoints").doc(String(DAY)))).total,
      40);

    await user().collection("challengeProgress").doc("a").delete();
    await join("a");
    assert.equal(
      await logDailyChallenge(db, UID, "a", DAY, NOW), "already-logged");
  });
});
