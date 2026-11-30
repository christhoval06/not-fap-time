// Firestore rules tests for public squads, join requests and squad stats.
// Run: cd server/rules-tests && npm test   (starts the emulators)
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

const OWNER = 'owner111';
const MEMBER = 'member222';
const ALICE = 'alice333';
const BOB = 'bobby444';
const GROUP = 'spartans';

let env;

const memberToken = {
  firebase: { sign_in_provider: 'apple.com', identities: { 'apple.com': ['1234'] } },
};
const db = (uid) => env.authenticatedContext(uid, memberToken).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));
const anon = (uid) => `Vanguard-${uid.slice(0, 4).toUpperCase()}`;

const listingRef = (f, id = GROUP) => doc(f, 'squadDirectory', id);
const requestRef = (f, uid, id = GROUP) => doc(f, 'squadJoinRequests', `${id}_${uid}`);
const statsRef = (f) => doc(f, 'groups', GROUP, 'stats', 'summary');
const joinRequest = (uid, extra = {}) => ({
  groupId: GROUP,
  uid,
  ownerUid: OWNER,
  handle: anon(uid),
  createdAt: serverTimestamp(),
  ...extra,
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notfap',
    firestore: { rules: readFileSync('../rules/firestore.rules', 'utf8') },
  });
});

after(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (f) => {
    await setDoc(doc(f, 'groups', GROUP), {
      name: 'The 90-Day Spartans',
      memberIds: [OWNER, MEMBER],
      createdBy: OWNER,
      keyVersion: 1,
    });
    await setDoc(listingRef(f), {
      name: 'The 90-Day Spartans',
      ownerUid: OWNER,
      memberCount: 2,
      tags: [],
      focusArea: 'fitness',
      searchTokens: ['spartans'],
    });
  });
});

describe('squad directory', () => {
  it('is readable by members only and never client-writable', async () => {
    await assertSucceeds(getDoc(listingRef(db(ALICE))));
    await assertSucceeds(getDocs(query(collection(db(ALICE), 'squadDirectory'),
      where('searchTokens', 'array-contains', 'spartans'))));
    await assertFails(getDoc(listingRef(env.unauthenticatedContext().firestore())));
    await assertFails(updateDoc(listingRef(db(OWNER)), { memberCount: 50 }));
    await assertFails(setDoc(listingRef(db(ALICE), 'fake'), { name: 'Spam' }));
  });
});

describe('join requests', () => {
  it('lets a non-member request to join a listed squad', async () => {
    await assertSucceeds(setDoc(requestRef(db(ALICE), ALICE), joinRequest(ALICE)));
  });

  it('rejects members, unlisted squads and spoofed fields', async () => {
    await assertFails(setDoc(requestRef(db(MEMBER), MEMBER), joinRequest(MEMBER)));
    await seed((f) => deleteDoc(listingRef(f)));
    await assertFails(setDoc(requestRef(db(ALICE), ALICE), joinRequest(ALICE)));
  });

  it('rejects a wrong owner, handle, requester, id or extra fields', async () => {
    const f = db(ALICE);
    await assertFails(setDoc(requestRef(f, ALICE), joinRequest(ALICE, { ownerUid: ALICE })));
    await assertFails(setDoc(requestRef(f, ALICE), joinRequest(ALICE, { handle: 'Admin' })));
    await assertFails(setDoc(requestRef(f, BOB), joinRequest(BOB)));
    await assertFails(setDoc(doc(f, 'squadJoinRequests', 'x'), joinRequest(ALICE)));
    await assertFails(setDoc(requestRef(f, ALICE), joinRequest(ALICE, { message: 'hi' })));
    await assertFails(setDoc(requestRef(f, ALICE), joinRequest(ALICE, { createdAt: new Date(0) })));
  });

  it('is visible to the requester and the owner, not other members', async () => {
    await seed((f) => setDoc(requestRef(f, ALICE), { groupId: GROUP, uid: ALICE, ownerUid: OWNER, handle: 'x' }));
    await assertSucceeds(getDoc(requestRef(db(ALICE), ALICE)));
    await assertSucceeds(getDoc(requestRef(db(OWNER), ALICE)));
    await assertFails(getDoc(requestRef(db(MEMBER), ALICE)));
    await assertFails(getDoc(requestRef(db(BOB), ALICE)));

    const requests = (f) => collection(f, 'squadJoinRequests');
    await assertSucceeds(getDocs(query(requests(db(OWNER)), where('ownerUid', '==', OWNER))));
    await assertSucceeds(getDocs(query(requests(db(ALICE)), where('uid', '==', ALICE))));
    await assertFails(getDocs(query(requests(db(BOB)), where('ownerUid', '==', OWNER))));
  });

  it('can be cancelled by the requester or declined by the owner only', async () => {
    const seedRequest = () =>
      seed((f) => setDoc(requestRef(f, ALICE), { groupId: GROUP, uid: ALICE, ownerUid: OWNER, handle: 'x' }));
    await seedRequest();
    await assertFails(deleteDoc(requestRef(db(MEMBER), ALICE)));
    await assertFails(updateDoc(requestRef(db(OWNER), ALICE), { uid: BOB }));
    await assertSucceeds(deleteDoc(requestRef(db(OWNER), ALICE)));
    await seedRequest();
    await assertSucceeds(deleteDoc(requestRef(db(ALICE), ALICE)));
  });
});

describe('squad stats and sprint', () => {
  it('stats are members-only and server-written', async () => {
    await seed((f) => setDoc(statsRef(f), { memberCount: 3, avgStreak: 20, cleanTodayPct: 67 }));
    await assertSucceeds(getDoc(statsRef(db(MEMBER))));
    await assertFails(getDoc(statsRef(db(ALICE))));
    await assertFails(setDoc(statsRef(db(OWNER)), { avgStreak: 999 }));
  });

  it('members cannot set a sprint directly', async () => {
    await assertFails(updateDoc(doc(db(OWNER), 'groups', GROUP), {
      sprint: { startDay: 1, lengthDays: 90 },
    }));
  });
});
