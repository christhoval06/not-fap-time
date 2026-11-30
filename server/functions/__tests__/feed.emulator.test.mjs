// Integration tests for squad feed upkeep against the Firestore emulator.
// Run: cd server/functions && npm test
import {after, before, beforeEach, describe, it} from "node:test";
import assert from "node:assert/strict";
import {deleteApp, initializeApp} from "firebase-admin/app";
import {getFirestore} from "firebase-admin/firestore";
import {deletePostChildren, recountPost} from "../lib/services/feed.js";

const PROJECT_ID = "demo-notfap";
const GROUP = "spartans";
const skip = !process.env.FIRESTORE_EMULATOR_HOST &&
  "FIRESTORE_EMULATOR_HOST not set";

describe("feed upkeep (emulator)", {skip}, () => {
  let app;
  let db;
  const post = () => db.collection("groups").doc(GROUP)
    .collection("posts").doc("p1");

  before(() => {
    app = initializeApp({projectId: PROJECT_ID}, "feed-test");
    db = getFirestore(app);
  });

  after(() => deleteApp(app));

  beforeEach(async () => {
    await fetch(
      `http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/` +
        `${PROJECT_ID}/databases/(default)/documents`,
      {method: "DELETE"},
    );
    await post().set({authorId: "a", ciphertext: "x", keyVersion: 1});
  });

  it("counts reactions and comments, idempotently", async () => {
    for (const uid of ["a", "b", "c"]) {
      await post().collection("reactions").doc(uid).set({});
    }
    await post().collection("comments").doc("c1").set({});

    assert.equal(await recountPost(db, GROUP, "p1", "reactions"), 3);
    assert.equal(await recountPost(db, GROUP, "p1", "reactions"), 3);
    assert.equal(await recountPost(db, GROUP, "p1", "comments"), 1);
    const data = (await post().get()).data();
    assert.equal(data.reactionCount, 3);
    assert.equal(data.commentCount, 1);

    await post().collection("reactions").doc("b").delete();
    assert.equal(await recountPost(db, GROUP, "p1", "reactions"), 2);
    assert.equal((await post().get()).get("reactionCount"), 2);
  });

  it("does nothing for a deleted post", async () => {
    await post().delete();
    assert.equal(await recountPost(db, GROUP, "p1", "reactions"), null);
    assert.equal((await post().get()).exists, false);
  });

  it("removes a deleted post's reactions and comments", async () => {
    await post().collection("reactions").doc("a").set({});
    await post().collection("comments").doc("c1").set({});
    await post().delete();
    await deletePostChildren(db, GROUP, "p1");
    assert.equal((await post().collection("reactions").get()).size, 0);
    assert.equal((await post().collection("comments").get()).size, 0);
  });
});
