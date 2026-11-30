// Firestore rules tests for usernames (handles) and linked accounts.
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
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';

const ALICE = 'alice123';
const BOB = 'bobby456';
const today = Math.floor(Date.now() / 86_400_000);

let env;

const linkedToken = (provider = 'google.com') => ({
  firebase: { sign_in_provider: provider, identities: { [provider]: ['1234'] } },
});
const anonymousToken = { firebase: { sign_in_provider: 'anonymous', identities: {} } };

const linkedDb = (uid, provider) =>
  env.authenticatedContext(uid, linkedToken(provider)).firestore();
const anonDb = (uid) => env.authenticatedContext(uid, anonymousToken).firestore();

/** changeCount 0 = the random starter name; later changes carry changedAt. */
const profile = (handle, changeCount = 0) => ({
  handle,
  handleKey: handle.toLowerCase(),
  updatedAtMs: Date.now(),
  changeCount,
  ...(changeCount > 0 ? { changedAt: serverTimestamp() } : {}),
});

/** The same batch the app sends: profile + reservation (+ release of old name). */
function claim(firestore, uid, handle, previousKey = null, changeCount = 0) {
  const batch = writeBatch(firestore);
  batch.set(doc(firestore, 'users', uid), profile(handle, changeCount));
  if (previousKey !== handle.toLowerCase()) {
    batch.set(doc(firestore, 'handles', handle.toLowerCase()), { uid });
    if (previousKey) {
      batch.delete(doc(firestore, 'handles', previousKey));
    }
  }
  return batch.commit();
}

const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notfap',
    firestore: { rules: readFileSync('../rules/firestore.rules', 'utf8') },
  });
});

after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

describe('claiming a username', () => {
  it('lets a Google-linked user claim a free name', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
  });

  it('lets an Apple-linked user claim a free name', async () => {
    await assertSucceeds(claim(linkedDb(ALICE, 'apple.com'), ALICE, 'Calm_Falcon'));
  });

  it('rejects anonymous (guest) users', async () => {
    await assertFails(claim(anonDb(ALICE), ALICE, 'Calm_Falcon'));
  });

  it('rejects a name already taken, ignoring case', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    await assertFails(claim(linkedDb(BOB), BOB, 'calm_FALCON'));
  });

  it('rejects invalid or reserved names', async () => {
    for (const bad of ['ab', 'a'.repeat(21), 'has space', 'emoji🙂', 'Vanguard_X', 'Admin1']) {
      await assertFails(claim(linkedDb(ALICE), ALICE, bad));
    }
  });

  it('rejects a profile without the matching reservation', async () => {
    await assertFails(setDoc(doc(linkedDb(ALICE), 'users', ALICE), profile('Calm_Falcon')));
  });

  it('rejects reserving a name for someone else', async () => {
    const firestore = linkedDb(ALICE);
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, 'users', ALICE), profile('Calm_Falcon'));
    batch.set(doc(firestore, 'handles', 'calm_falcon'), { uid: BOB });
    await assertFails(batch.commit());
  });

  it('rejects a reservation without updating the profile (hoarding)', async () => {
    await assertFails(setDoc(doc(linkedDb(ALICE), 'handles', 'spare_name'), { uid: ALICE }));
  });

  it('rejects extra profile fields such as an email', async () => {
    const firestore = linkedDb(ALICE);
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, 'users', ALICE), { ...profile('Calm_Falcon'), email: 'a@x.com' });
    batch.set(doc(firestore, 'handles', 'calm_falcon'), { uid: ALICE });
    await assertFails(batch.commit());
  });
});

describe('changing a username', () => {
  it('allows switching names when the old one is released', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Iron_Wolf', 'calm_falcon', 1));
    // The released name is now free for someone else.
    await assertSucceeds(claim(linkedDb(BOB), BOB, 'Calm_Falcon'));
  });

  it('allows changing only the capitalisation', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'CALM_falcon', 'calm_falcon', 1));
  });

  it('rejects switching while keeping the old reservation', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    const firestore = linkedDb(ALICE);
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, 'users', ALICE), profile('Iron_Wolf', 1));
    batch.set(doc(firestore, 'handles', 'iron_wolf'), { uid: ALICE });
    await assertFails(batch.commit());
  });

  it('never lets someone delete another member reservation', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    await assertFails(deleteDoc(doc(linkedDb(BOB), 'handles', 'calm_falcon')));
  });

  it('never lets the owner delete the profile (that would reset the change counter)', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    const firestore = linkedDb(ALICE);
    const batch = writeBatch(firestore);
    batch.delete(doc(firestore, 'users', ALICE));
    batch.delete(doc(firestore, 'handles', 'calm_falcon'));
    await assertFails(batch.commit());
  });
});

describe('change limits (3 changes, 14 days apart)', () => {
  const DAY_MS = 86_400_000;
  const daysAgo = (days) => Timestamp.fromMillis(Date.now() - days * DAY_MS);

  /** Seeds a member who owns `handle`, bypassing rules. */
  const seedProfile = (handle, changeCount, changedAt) =>
    seed(async (db) => {
      const data = { handle, handleKey: handle.toLowerCase(), updatedAtMs: 1, changeCount };
      if (changedAt) {
        data.changedAt = changedAt;
      }
      await setDoc(doc(db, 'users', ALICE), data);
      await setDoc(doc(db, 'handles', handle.toLowerCase()), { uid: ALICE });
    });

  it('starts at zero: a starter name claiming changes already used is rejected', async () => {
    await assertFails(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon', null, 1));
  });

  it('allows the first change right after the starter name', async () => {
    await seedProfile('Calm_Falcon482', 0);
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Iron_Wolf', 'calm_falcon482', 1));
  });

  it('rejects a change inside the 14-day cooldown', async () => {
    await seedProfile('Iron_Wolf', 1, daysAgo(13));
    await assertFails(claim(linkedDb(ALICE), ALICE, 'Quiet_Oak', 'iron_wolf', 2));
  });

  it('allows a change once 14 days have passed', async () => {
    await seedProfile('Iron_Wolf', 1, daysAgo(14.01));
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Quiet_Oak', 'iron_wolf', 2));
  });

  it('rejects a fourth change, however long ago the third was', async () => {
    await seedProfile('Iron_Wolf', 3, daysAgo(400));
    await assertFails(claim(linkedDb(ALICE), ALICE, 'Quiet_Oak', 'iron_wolf', 4));
  });

  it('rejects a change that does not count itself', async () => {
    await seedProfile('Iron_Wolf', 1, daysAgo(30));
    await assertFails(claim(linkedDb(ALICE), ALICE, 'Quiet_Oak', 'iron_wolf', 1));
  });

  it('rejects a change with a client-chosen time (backdating the cooldown)', async () => {
    await seedProfile('Iron_Wolf', 1, daysAgo(30));
    const firestore = linkedDb(ALICE);
    const batch = writeBatch(firestore);
    batch.set(doc(firestore, 'users', ALICE), {
      ...profile('Quiet_Oak', 2),
      changedAt: daysAgo(60),
    });
    batch.set(doc(firestore, 'handles', 'quiet_oak'), { uid: ALICE });
    batch.delete(doc(firestore, 'handles', 'iron_wolf'));
    await assertFails(batch.commit());
  });

  it('rejects resetting the counter while keeping the same name', async () => {
    await seedProfile('Iron_Wolf', 2, daysAgo(30));
    await assertFails(
      setDoc(doc(linkedDb(ALICE), 'users', ALICE), {
        handle: 'Iron_Wolf',
        handleKey: 'iron_wolf',
        updatedAtMs: 2,
        changeCount: 0,
      }),
    );
  });

  it('treats a profile from before the limits as 0 changes used', async () => {
    await seed(async (db) => {
      await setDoc(doc(db, 'users', ALICE), { handle: 'Old_Name', handleKey: 'old_name', updatedAtMs: 1 });
      await setDoc(doc(db, 'handles', 'old_name'), { uid: ALICE });
    });
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'New_Name', 'old_name', 1));
  });
});

describe('reading', () => {
  it('lets signed-in users check one name, but not list the registry', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    await assertSucceeds(getDoc(doc(linkedDb(BOB), 'handles', 'calm_falcon')));
    await assertFails(getDocs(collection(linkedDb(BOB), 'handles')));
    await assertFails(getDoc(doc(anonDb(BOB), 'handles', 'calm_falcon')));
  });

  it('keeps users/{uid} private to its owner', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    await assertSucceeds(getDoc(doc(linkedDb(ALICE), 'users', ALICE)));
    await assertFails(getDoc(doc(linkedDb(BOB), 'users', ALICE)));
  });
});

describe('leaderboard name', () => {
  const streak = { currentDays: 3, bestDays: 3, lastCheckInDate: '2026-11-28', lastCheckInDay: today, updatedAtMs: 1 };
  const entry = (handle) => ({ handle, currentDays: 3, bestDays: 3, updatedAt: serverTimestamp() });

  beforeEach(() => seed((db) => setDoc(doc(db, 'users', ALICE, 'streaks', 'current'), streak)));

  it('uses the default name while no username is claimed', async () => {
    await assertSucceeds(setDoc(doc(linkedDb(ALICE), 'leaderboard', ALICE), entry('Vanguard-ALIC')));
    await assertFails(setDoc(doc(linkedDb(ALICE), 'leaderboard', ALICE), entry('Calm_Falcon')));
    await assertFails(setDoc(doc(anonDb(ALICE), 'leaderboard', ALICE), entry('Vanguard-ALIC')));
  });

  it('must use the claimed username once there is one', async () => {
    await assertSucceeds(claim(linkedDb(ALICE), ALICE, 'Calm_Falcon'));
    await assertSucceeds(setDoc(doc(linkedDb(ALICE), 'leaderboard', ALICE), entry('Calm_Falcon')));
    await assertFails(setDoc(doc(linkedDb(ALICE), 'leaderboard', ALICE), entry('Vanguard-ALIC')));
    await assertFails(setDoc(doc(linkedDb(ALICE), 'leaderboard', ALICE), entry('Someone_Else')));
  });
});
