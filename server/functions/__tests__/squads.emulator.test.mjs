// Integration tests for public squads against the Firestore emulator.
// Run: cd server/functions && npm test
import {after, before, beforeEach, describe, it} from "node:test";
import assert from "node:assert/strict";
import {deleteApp, initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import {
  approveJoinRequest,
  publishSquad,
  refreshAllSquadStats,
  setSprint,
  syncListing,
  unpublishSquad,
} from "../lib/services/squadDirectory.js";

const PROJECT_ID = "demo-notfap";
const OWNER = "owner111";
const MEMBER = "member222";
const STRANGER = "stranger333";
const GROUP = "spartans";
const NOW = 20787 * 86_400_000 + 3_600_000;
const skip = !process.env.FIRESTORE_EMULATOR_HOST &&
  "FIRESTORE_EMULATOR_HOST not set";
const profile = {description: "90 days, daily cold plunges",
  tags: ["coldPlunge"], focusArea: "fitness"};

describe("public squads (emulator)", {skip}, () => {
  let app;
  let db;
  const group = () => db.collection("groups").doc(GROUP);
  const listing = () => db.collection("squadDirectory").doc(GROUP);
  const data = async (ref) => (await ref.get()).data();

  before(() => {
    app = initializeApp({projectId: PROJECT_ID}, "squads-test");
    db = getFirestore(app);
  });

  after(() => deleteApp(app));

  beforeEach(async () => {
    await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/` +
        `${PROJECT_ID}/databases/(default)/documents`,
      {method: "DELETE"},
    );
    await group().set({name: "The 90-Day Spartans",
      memberIds: [OWNER, MEMBER], createdBy: OWNER, keyVersion: 1});
  });

  it("only the owner can list a squad; the listing mirrors the group",
    async () => {
      assert.equal(await publishSquad(db, MEMBER, GROUP, profile),
        "not-owner");
      assert.equal(await publishSquad(db, OWNER, GROUP, profile), null);
      const listed = await data(listing());
      assert.equal(listed.name, "The 90-Day Spartans");
      assert.equal(listed.ownerUid, OWNER);
      assert.equal(listed.memberCount, 2);
      assert.equal(listed.focusArea, "fitness");
      assert.ok(listed.searchTokens.includes("spartans"));
      assert.equal(listed.sprint, null);
    });

  it("approving a request adds the member and clears the request",
    async () => {
      await publishSquad(db, OWNER, GROUP, profile);
      const request = db.collection("squadJoinRequests")
        .doc(`${GROUP}_${STRANGER}`);
      await request.set({groupId: GROUP, uid: STRANGER, ownerUid: OWNER});

      assert.equal(await approveJoinRequest(db, MEMBER, GROUP, STRANGER),
        "not-owner");
      assert.equal(await approveJoinRequest(db, OWNER, GROUP, STRANGER), null);
      assert.deepEqual((await data(group())).memberIds,
        [OWNER, MEMBER, STRANGER]);
      assert.equal((await request.get()).exists, false);
      assert.equal(await approveJoinRequest(db, OWNER, GROUP, STRANGER),
        "request-not-found");
    });

  it("refuses to approve into a full squad", async () => {
    await group().update({memberIds: Array.from({length: 50},
      (_, i) => `m${i}`)});
    await db.collection("squadJoinRequests").doc(`${GROUP}_${STRANGER}`)
      .set({groupId: GROUP, uid: STRANGER, ownerUid: OWNER});
    assert.equal(await approveJoinRequest(db, OWNER, GROUP, STRANGER), "full");
  });

  it("sprints and renames flow into the listing through syncListing",
    async () => {
      await publishSquad(db, OWNER, GROUP, profile);
      assert.equal(await setSprint(db, OWNER, GROUP,
        {startDay: 20787, lengthDays: 90}), null);
      await group().update({name: "Iron Spartans"});
      await syncListing(db, GROUP, await data(group()));
      const listed = await data(listing());
      assert.deepEqual(listed.sprint, {startDay: 20787, lengthDays: 90});
      assert.equal(listed.name, "Iron Spartans");
      assert.ok(listed.searchTokens.includes("iron"));

      await syncListing(db, GROUP, undefined);
      assert.equal((await listing().get()).exists, false);
    });

  it("unlisting removes the listing and pending requests", async () => {
    await publishSquad(db, OWNER, GROUP, profile);
    await db.collection("squadJoinRequests").doc(`${GROUP}_${STRANGER}`)
      .set({groupId: GROUP, uid: STRANGER, ownerUid: OWNER});
    assert.equal(await unpublishSquad(db, OWNER, GROUP), null);
    assert.equal((await listing().get()).exists, false);
    assert.equal((await db.collection("squadJoinRequests").get()).size, 0);
  });

  it("publishes stats only for squads of 3+ members", async () => {
    await publishSquad(db, OWNER, GROUP, profile);
    const streak = (uid, currentDays, lastCheckInDay) =>
      db.collection("users").doc(uid).collection("streaks").doc("current")
        .set({currentDays, bestDays: currentDays, lastCheckInDay});
    await streak(OWNER, 30, 20787);
    await streak(MEMBER, 10, 20780);

    await refreshAllSquadStats(db, NOW);
    assert.equal((await group().collection("stats").doc("summary").get())
      .exists, false);
    assert.equal((await data(listing())).avgStreak, undefined);

    await group().update({memberIds: [OWNER, MEMBER, STRANGER]});
    await streak(STRANGER, 5, 20787);
    await refreshAllSquadStats(db, NOW);
    const stats = await data(group().collection("stats").doc("summary"));
    assert.equal(stats.avgStreak, 15);
    assert.equal(stats.cleanTodayPct, 67);
    assert.equal((await data(listing())).avgStreak, 15);
  });
});
