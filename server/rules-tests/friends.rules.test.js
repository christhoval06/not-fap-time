// Firestore rules tests for friends, focus tags and leaderboard mirrors.
// Run: cd server/rules-tests && npm test   (starts the Firestore emulator)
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
  deleteField,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

const ALICE = 'alice123';
const BOB = 'bobby456';
const CAROL = 'carol789';
const today = Math.floor(Date.now() / 86_400_000);

let env;

const memberToken = {
  firebase: { sign_in_provider: 'apple.com', identities: { 'apple.com': ['1234'] } },
};
const db = (uid) => env.authenticatedContext(uid, memberToken).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));
const anon = (uid) => `Vanguard-${uid.slice(0, 4).toUpperCase()}`;

const requestRef = (f, from, to) => doc(f, 'friendRequests', `${from}_${to}`);
const friendRef = (f, uid, friend) => doc(f, 'users', uid, 'friends', friend);
const focusRef = (f, uid) => doc(f, 'users', uid, 'profile', 'focus');
const statsRef = (f, uid) => doc(f, 'users', uid, 'stats', 'summary');
const streakRef = (f, uid) => doc(f, 'users', uid, 'streaks', 'current');
const entryRef = (f, uid) => doc(f, 'leaderboard', uid);

const request = (from, to, extra = {}) => ({
  from,
  to,
  fromHandle: anon(from),
  createdAt: serverTimestamp(),
  ...extra,
});

/** Users exist once they have a profile (every member gets a starter name). */
const seedUser = (uid, handle = null) =>
  seed((f) =>
    setDoc(
      doc(f, 'users', uid),
      handle
        ? { handle, handleKey: handle.toLowerCase(), changeCount: 0 }
        : { placeholder: true },
    ),
  );

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notfap',
    firestore: { rules: readFileSync('../rules/firestore.rules', 'utf8') },
  });
});

after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

describe('friend requests', () => {
  it('lets a member send a request to an existing user with their public handle', async () => {
    await seedUser(ALICE, 'Calm_Falcon');
    await seedUser(BOB);
    await assertSucceeds(
      setDoc(requestRef(db(ALICE), ALICE, BOB), request(ALICE, BOB, { fromHandle: 'Calm_Falcon' })),
    );
  });

  it('rejects a spoofed handle, sender, id, timestamp or extra fields', async () => {
    await seedUser(ALICE, 'Calm_Falcon');
    await seedUser(BOB);
    const f = db(ALICE);
    await assertFails(setDoc(requestRef(f, ALICE, BOB), request(ALICE, BOB, { fromHandle: 'Admin' })));
    await assertFails(setDoc(requestRef(f, CAROL, BOB), request(CAROL, BOB, { fromHandle: anon(CAROL) })));
    await assertFails(
      setDoc(doc(f, 'friendRequests', 'whatever'), request(ALICE, BOB, { fromHandle: 'Calm_Falcon' })),
    );
    await assertFails(
      setDoc(requestRef(f, ALICE, BOB), request(ALICE, BOB, { fromHandle: 'Calm_Falcon', createdAt: new Date(0) })),
    );
    await assertFails(
      setDoc(requestRef(f, ALICE, BOB), request(ALICE, BOB, { fromHandle: 'Calm_Falcon', note: 'hi' })),
    );
  });

  it('rejects requests to yourself, unknown users and existing friends', async () => {
    await seedUser(ALICE);
    await seedUser(BOB);
    await assertFails(setDoc(requestRef(db(ALICE), ALICE, ALICE), request(ALICE, ALICE)));
    await assertFails(setDoc(requestRef(db(ALICE), ALICE, CAROL), request(ALICE, CAROL)));
    await seed((f) => setDoc(friendRef(f, ALICE, BOB), { since: new Date() }));
    await assertFails(setDoc(requestRef(db(ALICE), ALICE, BOB), request(ALICE, BOB)));
  });

  it('is visible and deletable only by the two people involved', async () => {
    await seed((f) => setDoc(requestRef(f, ALICE, BOB), { from: ALICE, to: BOB, fromHandle: 'x', createdAt: new Date() }));
    await assertSucceeds(getDoc(requestRef(db(ALICE), ALICE, BOB)));
    await assertSucceeds(getDoc(requestRef(db(BOB), ALICE, BOB)));
    await assertFails(getDoc(requestRef(db(CAROL), ALICE, BOB)));
    await assertFails(deleteDoc(requestRef(db(CAROL), ALICE, BOB)));
    await assertFails(updateDoc(requestRef(db(BOB), ALICE, BOB), { to: CAROL }));
    await assertSucceeds(deleteDoc(requestRef(db(BOB), ALICE, BOB)));
  });

  it('allows listing my incoming and outgoing requests only', async () => {
    await seed((f) => setDoc(requestRef(f, ALICE, BOB), { from: ALICE, to: BOB, fromHandle: 'x', createdAt: new Date() }));
    const requests = (f) => collection(f, 'friendRequests');
    await assertSucceeds(getDocs(query(requests(db(BOB)), where('to', '==', BOB))));
    await assertSucceeds(getDocs(query(requests(db(ALICE)), where('from', '==', ALICE))));
    await assertFails(getDocs(query(requests(db(CAROL)), where('to', '==', BOB))));
    await assertFails(getDocs(requests(db(CAROL))));
  });
});

describe('friends, stats and focus docs', () => {
  it('friend lists and stats are owner-read and server-written', async () => {
    await seed((f) => setDoc(friendRef(f, ALICE, BOB), { since: new Date() }));
    await seed((f) => setDoc(statsRef(f, ALICE), { monthKey: '2026-11', monthlyGain: 3, recentDays: [] }));
    await assertSucceeds(getDoc(friendRef(db(ALICE), ALICE, BOB)));
    await assertSucceeds(getDoc(statsRef(db(ALICE), ALICE)));
    await assertFails(getDoc(friendRef(db(BOB), ALICE, BOB)));
    await assertFails(getDoc(statsRef(db(BOB), ALICE)));
    await assertFails(setDoc(friendRef(db(ALICE), ALICE, CAROL), { since: new Date() }));
    await assertFails(deleteDoc(friendRef(db(ALICE), ALICE, BOB)));
    await assertFails(setDoc(statsRef(db(ALICE), ALICE), { monthKey: '2026-11', monthlyGain: 99 }));
  });

  it('focus tags must come from the preset list', async () => {
    await assertSucceeds(setDoc(focusRef(db(ALICE), ALICE), { tagId: 'gymMonk' }));
    await assertFails(setDoc(focusRef(db(ALICE), ALICE), { tagId: 'My Real Name' }));
    await assertFails(setDoc(focusRef(db(ALICE), ALICE), { tagId: 'reader', extra: 1 }));
    await assertFails(setDoc(focusRef(db(BOB), ALICE), { tagId: 'reader' }));
  });
});

describe('leaderboard mirrors', () => {
  const seedStreak = () =>
    seed((f) =>
      setDoc(streakRef(f, ALICE), {
        currentDays: 9,
        bestDays: 20,
        lastCheckInDate: '2026-11-28',
        lastCheckInDay: today,
        updatedAtMs: Date.now(),
      }),
    );
  const entry = (extra = {}) => ({
    handle: anon(ALICE),
    currentDays: 9,
    bestDays: 20,
    points: 0,
    updatedAt: serverTimestamp(),
    ...extra,
  });

  it('accepts mirrors that match the streak, stats and focus docs', async () => {
    await seedStreak();
    await seed((f) => setDoc(statsRef(f, ALICE), { monthKey: '2026-11', monthlyGain: 6, recentDays: [today] }));
    await seed((f) => setDoc(focusRef(f, ALICE), { tagId: 'deepWork' }));
    await assertSucceeds(
      setDoc(
        entryRef(db(ALICE), ALICE),
        entry({ lastCheckInDay: today, monthKey: '2026-11', monthlyGain: 6, focusTag: 'deepWork' }),
      ),
    );
  });

  it('still accepts entries without the new fields (older app versions)', async () => {
    await seedStreak();
    await seed((f) => setDoc(statsRef(f, ALICE), { monthKey: '2026-11', monthlyGain: 6, recentDays: [] }));
    await assertSucceeds(setDoc(entryRef(db(ALICE), ALICE), entry()));
  });

  it('rejects inflated or mismatched mirrors', async () => {
    await seedStreak();
    await seed((f) => setDoc(statsRef(f, ALICE), { monthKey: '2026-11', monthlyGain: 6, recentDays: [] }));
    await seed((f) => setDoc(focusRef(f, ALICE), { tagId: 'deepWork' }));
    const f = db(ALICE);
    await assertFails(setDoc(entryRef(f, ALICE), entry({ monthKey: '2026-11', monthlyGain: 30 })));
    await assertFails(setDoc(entryRef(f, ALICE), entry({ monthKey: '2026-12', monthlyGain: 6 })));
    await assertFails(setDoc(entryRef(f, ALICE), entry({ lastCheckInDay: today + 1 })));
    await assertFails(setDoc(entryRef(f, ALICE), entry({ focusTag: 'gymMonk' })));
  });

  it('rejects a monthly gain before the server has recorded any', async () => {
    await seedStreak();
    await assertFails(setDoc(entryRef(db(ALICE), ALICE), entry({ monthKey: '2026-11', monthlyGain: 1 })));
  });

  it('allows changing only the focus tag together with the profile doc', async () => {
    await seedStreak();
    await assertSucceeds(setDoc(entryRef(db(ALICE), ALICE), entry()));
    const f = db(ALICE);
    const set = writeBatch(f);
    set.set(focusRef(f, ALICE), { tagId: 'reader' });
    set.update(entryRef(f, ALICE), { focusTag: 'reader' });
    await assertSucceeds(set.commit());

    await assertFails(updateDoc(entryRef(f, ALICE), { focusTag: 'stoic' }));

    const clear = writeBatch(f);
    clear.delete(focusRef(f, ALICE));
    clear.update(entryRef(f, ALICE), { focusTag: deleteField() });
    await assertSucceeds(clear.commit());
  });
});
