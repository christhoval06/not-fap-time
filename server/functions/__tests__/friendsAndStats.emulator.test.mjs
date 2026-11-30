// Integration tests for friends and check-in stats against the Firestore
// emulator. Run: cd server/functions && npm test
import {after, before, beforeEach, describe, it} from "node:test";
import assert from "node:assert/strict";
import {deleteApp, initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import {
  acceptFriendRequest,
  MAX_FRIENDS,
  removeFriend,
} from "../lib/services/friends.js";
import {recordCheckInStats} from "../lib/services/statsUpdates.js";

const PROJECT_ID = "demo-notfap";
const ALICE = "alice123";
const BOB = "bobby456";
const NOV_30 = 20787;
const skip = !process.env.FIRESTORE_EMULATOR_HOST &&
  "FIRESTORE_EMULATOR_HOST not set";

describe("friends and stats (emulator)", {skip}, () => {
  let app;
  let db;
  const friends = (uid) => db.collection("users").doc(uid)
    .collection("friends");
  const requestRef = (from, to) =>
    db.collection("friendRequests").doc(`${from}_${to}`);
  const exists = async (ref) => (await ref.get()).exists;

  before(() => {
    app = initializeApp({projectId: PROJECT_ID}, "friends-stats-test");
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

  it("accepting makes both users friends and clears both requests",
    async () => {
      await requestRef(ALICE, BOB).set({from: ALICE, to: BOB});
      await requestRef(BOB, ALICE).set({from: BOB, to: ALICE});

      assert.equal(await acceptFriendRequest(db, BOB, ALICE), null);
      assert.ok(await exists(friends(ALICE).doc(BOB)));
      assert.ok(await exists(friends(BOB).doc(ALICE)));
      assert.equal(await exists(requestRef(ALICE, BOB)), false);
      assert.equal(await exists(requestRef(BOB, ALICE)), false);
    });

  it("only the recipient can accept, and only an existing request",
    async () => {
      await requestRef(ALICE, BOB).set({from: ALICE, to: BOB});
      assert.equal(await acceptFriendRequest(db, ALICE, BOB), "not-found");
      assert.equal(await acceptFriendRequest(db, BOB, "nobody"), "not-found");
      assert.equal(await exists(friends(BOB).doc(ALICE)), false);
    });

  it("enforces the friend limit", async () => {
    const batch = db.batch();
    for (let i = 0; i < MAX_FRIENDS; i++) {
      batch.set(friends(BOB).doc(`f${i}`), {since: new Date()});
    }
    await batch.commit();
    await requestRef(ALICE, BOB).set({from: ALICE, to: BOB});
    assert.equal(await acceptFriendRequest(db, BOB, ALICE), "friend-limit");
    assert.ok(await exists(requestRef(ALICE, BOB)));
  });

  it("removing a friend ends it on both sides", async () => {
    await friends(ALICE).doc(BOB).set({since: new Date()});
    await friends(BOB).doc(ALICE).set({since: new Date()});
    await removeFriend(db, ALICE, BOB);
    assert.equal(await exists(friends(ALICE).doc(BOB)), false);
    assert.equal(await exists(friends(BOB).doc(ALICE)), false);
  });

  it("records check-in stats and mirrors them onto the leaderboard",
    async () => {
      const entry = db.collection("leaderboard").doc(ALICE);
      await entry.set({currentDays: 1});
      await recordCheckInStats(db, ALICE, NOV_30 - 1);
      assert.equal(await recordCheckInStats(db, ALICE, NOV_30 - 1), null);
      await recordCheckInStats(db, ALICE, NOV_30);

      const stats = (await db.collection("users").doc(ALICE)
        .collection("stats").doc("summary").get()).data();
      assert.equal(stats.monthKey, "2026-11");
      assert.equal(stats.monthlyGain, 2);
      assert.deepEqual(stats.recentDays, [NOV_30 - 1, NOV_30]);
      const mirrored = (await entry.get()).data();
      assert.equal(mirrored.monthKey, "2026-11");
      assert.equal(mirrored.monthlyGain, 2);
    });

  it("does not create a leaderboard entry for users not on it", async () => {
    await recordCheckInStats(db, BOB, NOV_30);
    assert.equal(
      await exists(db.collection("leaderboard").doc(BOB)), false);
  });
});
