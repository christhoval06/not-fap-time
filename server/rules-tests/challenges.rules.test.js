// Firestore rules tests for challenges and points.
// Run: cd server/rules-tests && npm test   (starts the Firestore emulator)
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const UID = 'alice123';
const OTHER = 'bobby456';
const today = Math.floor(Date.now() / 86_400_000);

let env;

const memberToken = {
  firebase: { sign_in_provider: 'apple.com', identities: { 'apple.com': ['1234'] } },
};
const db = (uid) => env.authenticatedContext(uid, memberToken).firestore();
const challengeRef = (firestore, id = 'week1') => doc(firestore, 'challenges', id);
const progressRef = (firestore, uid = UID, id = 'week1') =>
  doc(firestore, 'users', uid, 'challengeProgress', id);
const ledgerRef = (firestore, uid = UID, id = 'week1') =>
  doc(firestore, 'users', uid, 'pointsLedger', id);
const summaryRef = (firestore, uid = UID) =>
  doc(firestore, 'users', uid, 'points', 'summary');
const streakRef = (firestore, uid = UID) =>
  doc(firestore, 'users', uid, 'streaks', 'current');
const entryRef = (firestore, uid = UID) => doc(firestore, 'leaderboard', uid);

const challenge = (overrides = {}) => ({
  title: { en: 'Seven clean days' },
  description: { en: 'Check in seven days in a row.' },
  type: 'cleanRun',
  target: 7,
  points: 50,
  startDay: today - 3,
  endDay: today + 10,
  active: true,
  ...overrides,
});

const entry = (uid, extra = {}) => ({
  handle: `Vanguard-${uid.slice(0, 4).toUpperCase()}`,
  currentDays: 9,
  bestDays: 20,
  updatedAt: serverTimestamp(),
  ...extra,
});

/** Writes docs with rules disabled (admin / Cloud Function side). */
const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));
const seedChallenge = (data = challenge(), id = 'week1') =>
  seed((f) => setDoc(challengeRef(f, id), data));

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notfap',
    firestore: { rules: readFileSync('../rules/firestore.rules', 'utf8') },
  });
});

after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

describe('challenge catalog', () => {
  it('is readable by members only and never writable by clients', async () => {
    await seedChallenge();
    await assertSucceeds(getDoc(challengeRef(db(UID))));
    await assertFails(getDoc(challengeRef(env.unauthenticatedContext().firestore())));
    await assertFails(setDoc(challengeRef(db(UID), 'mine'), challenge({ points: 1000 })));
    await assertFails(updateDoc(challengeRef(db(UID)), { points: 1000 }));
  });
});

describe('joining a challenge', () => {
  it('allows joining an open challenge with only a server timestamp', async () => {
    await seedChallenge();
    await assertSucceeds(setDoc(progressRef(db(UID)), { joinedAt: serverTimestamp() }));
    await assertSucceeds(getDoc(progressRef(db(UID))));
  });

  it('rejects a client-written progress or status', async () => {
    await seedChallenge();
    await assertFails(
      setDoc(progressRef(db(UID)), { joinedAt: serverTimestamp(), progress: 7 }),
    );
    await assertFails(
      setDoc(progressRef(db(UID)), { joinedAt: serverTimestamp(), status: 'completed' }),
    );
    await assertFails(setDoc(progressRef(db(UID)), { joinedAt: new Date(0) }));
  });

  it('rejects updating progress after joining', async () => {
    await seedChallenge();
    await assertSucceeds(setDoc(progressRef(db(UID)), { joinedAt: serverTimestamp() }));
    await assertFails(updateDoc(progressRef(db(UID)), { progress: 7 }));
  });

  it('rejects unknown, inactive, ended and not-yet-open challenges', async () => {
    await assertFails(setDoc(progressRef(db(UID), UID, 'nope'), { joinedAt: serverTimestamp() }));

    await seedChallenge(challenge({ active: false }), 'off');
    await assertFails(setDoc(progressRef(db(UID), UID, 'off'), { joinedAt: serverTimestamp() }));

    await seedChallenge(challenge({ startDay: today - 20, endDay: today - 2 }), 'ended');
    await assertFails(setDoc(progressRef(db(UID), UID, 'ended'), { joinedAt: serverTimestamp() }));

    await seedChallenge(challenge({ startDay: today + 2, endDay: today + 9 }), 'later');
    await assertFails(setDoc(progressRef(db(UID), UID, 'later'), { joinedAt: serverTimestamp() }));
  });

  it('allows joining one day either side of the window (time zones)', async () => {
    await seedChallenge(challenge({ startDay: today + 1, endDay: today + 8 }), 'soon');
    await assertSucceeds(setDoc(progressRef(db(UID), UID, 'soon'), { joinedAt: serverTimestamp() }));
    await seedChallenge(challenge({ startDay: today - 8, endDay: today - 1 }), 'justEnded');
    await assertSucceeds(
      setDoc(progressRef(db(UID), UID, 'justEnded'), { joinedAt: serverTimestamp() }),
    );
  });

  it('rejects rejoining a challenge that already paid out', async () => {
    await seedChallenge();
    await seed((f) => setDoc(ledgerRef(f), { points: 50, awardedAt: new Date() }));
    await assertFails(setDoc(progressRef(db(UID)), { joinedAt: serverTimestamp() }));
  });

  it('blocks joining or reading for another user', async () => {
    await seedChallenge();
    await assertFails(setDoc(progressRef(db(UID), OTHER), { joinedAt: serverTimestamp() }));
    await seed((f) => setDoc(progressRef(f, OTHER), { joinedAt: new Date(), progress: 2 }));
    await assertFails(getDoc(progressRef(db(UID), OTHER)));
  });
});

describe('leaving a challenge', () => {
  it('allows leaving an active challenge', async () => {
    await seed((f) => setDoc(progressRef(f), { joinedAt: new Date(), progress: 3, status: 'active' }));
    await assertSucceeds(deleteDoc(progressRef(db(UID))));
  });

  it('keeps a completed challenge on record', async () => {
    await seed((f) => setDoc(progressRef(f), { joinedAt: new Date(), progress: 7, status: 'completed' }));
    await assertFails(deleteDoc(progressRef(db(UID))));
  });
});

describe('points ledger and summary', () => {
  it('are owner-readable and never client-writable', async () => {
    await seed((f) => setDoc(summaryRef(f), { total: 50, updatedAt: new Date() }));
    await seed((f) => setDoc(ledgerRef(f), { points: 50, awardedAt: new Date() }));
    await assertSucceeds(getDoc(summaryRef(db(UID))));
    await assertSucceeds(getDoc(ledgerRef(db(UID))));
    await assertFails(getDoc(summaryRef(db(OTHER), UID)));
    await assertFails(setDoc(summaryRef(db(UID)), { total: 99999 }));
    await assertFails(updateDoc(summaryRef(db(UID)), { total: 99999 }));
    await assertFails(setDoc(ledgerRef(db(UID), UID, 'fake'), { points: 1000 }));
    await assertFails(deleteDoc(ledgerRef(db(UID))));
  });

  it('keeps daily habit points read-only for the owner', async () => {
    const dayRef = (firestore, uid = UID) =>
      doc(firestore, 'users', uid, 'dailyPoints', String(today));
    await seed((f) => setDoc(dayRef(f), { total: 10, claimed: ['read'] }));
    await assertSucceeds(getDoc(dayRef(db(UID))));
    await assertFails(getDoc(dayRef(db(OTHER), UID)));
    await assertFails(setDoc(dayRef(db(UID)), { total: 0, claimed: [] }));
    await assertFails(deleteDoc(dayRef(db(UID))));
  });
});

describe('leaderboard points', () => {
  const seedStreak = () =>
    seed((f) =>
      setDoc(streakRef(f), {
        currentDays: 9,
        bestDays: 20,
        lastCheckInDate: '2026-11-28',
        lastCheckInDay: today,
        updatedAtMs: Date.now(),
      }),
    );

  it('allows publishing points equal to the server summary', async () => {
    await seedStreak();
    await seed((f) => setDoc(summaryRef(f), { total: 120, updatedAt: new Date() }));
    await assertSucceeds(setDoc(entryRef(db(UID)), entry(UID, { points: 120 })));
  });

  it('allows 0 points (or none) before any are earned', async () => {
    await seedStreak();
    await assertSucceeds(setDoc(entryRef(db(UID)), entry(UID, { points: 0 })));
    await assertSucceeds(setDoc(entryRef(db(UID)), entry(UID)));
  });

  it('rejects inflated points', async () => {
    await seedStreak();
    await assertFails(setDoc(entryRef(db(UID)), entry(UID, { points: 500 })));
    await seed((f) => setDoc(summaryRef(f), { total: 120, updatedAt: new Date() }));
    await assertFails(setDoc(entryRef(db(UID)), entry(UID, { points: 121 })));
  });

  it('rejects dropping earned points from the entry', async () => {
    await seedStreak();
    await seed((f) => setDoc(summaryRef(f), { total: 120, updatedAt: new Date() }));
    await assertFails(setDoc(entryRef(db(UID)), entry(UID)));
  });
});
