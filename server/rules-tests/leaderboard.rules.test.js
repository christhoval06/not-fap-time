// Firestore rules tests for the function-free leaderboard.
// Run: cd server/rules-tests && npm test
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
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
  writeBatch,
} from 'firebase/firestore';

const UID = 'alice123';
const OTHER = 'bobby456';
const today = Math.floor(Date.now() / 86_400_000);

let env;

const memberToken = {
  firebase: { sign_in_provider: 'apple.com', identities: { 'apple.com': ['1234'] } },
};
const db = (uid) => env.authenticatedContext(uid, memberToken).firestore();
const streakRef = (firestore, uid = UID) =>
  doc(firestore, 'users', uid, 'streaks', 'current');
const entryRef = (firestore, uid = UID) => doc(firestore, 'leaderboard', uid);
const avatarRef = (firestore, uid = UID) =>
  doc(firestore, 'users', uid, 'profile', 'avatar');
const preset = { iconId: 'moon', toneId: 'primary' };
const photoPath = (uid) => `/v0/b/demo-notfap.appspot.com/o/avatars%2F${uid}%2Fphoto_01.jpg?alt=media&token=`;
const photoUrl = (uid = UID) => `https://firebasestorage.googleapis.com${photoPath(uid)}abc-123`;
const photo = { photoUrl: photoUrl() };

const streak = (currentDays, bestDays, lastCheckInDay) => ({
  currentDays,
  bestDays,
  lastCheckInDate: lastCheckInDay === null ? null : '2026-11-28',
  lastCheckInDay,
  updatedAtMs: Date.now(),
});

const entry = (uid, currentDays, bestDays) => ({
  handle: `Vanguard-${uid.slice(0, 4).toUpperCase()}`,
  currentDays,
  bestDays,
  updatedAt: serverTimestamp(),
});

/** Seeds the stored streak, bypassing rules. */
const seedStreak = (data, uid = UID) =>
  env.withSecurityRulesDisabled((ctx) => setDoc(streakRef(ctx.firestore(), uid), data));

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notfap',
    firestore: { rules: readFileSync('../rules/firestore.rules', 'utf8') },
  });
});

after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

describe('streak document', () => {
  it('allows a first check-in today', async () => {
    await assertSucceeds(setDoc(streakRef(db(UID)), streak(1, 1, today)));
  });

  it('allows the first check-in on yesterday or tomorrow (time zones)', async () => {
    await assertSucceeds(setDoc(streakRef(db(UID)), streak(1, 1, today - 1)));
    await env.clearFirestore();
    await assertSucceeds(setDoc(streakRef(db(UID)), streak(1, 1, today + 1)));
  });

  it('rejects creating a doc with an inflated streak', async () => {
    await assertFails(setDoc(streakRef(db(UID)), streak(500, 500, today)));
  });

  it('rejects a day outside the ±1 window (clock tampering)', async () => {
    await assertFails(setDoc(streakRef(db(UID)), streak(1, 1, today + 2)));
    await assertFails(setDoc(streakRef(db(UID)), streak(1, 1, today - 2)));
  });

  it('allows +1 on a later day and raises best', async () => {
    await seedStreak(streak(4, 4, today - 1));
    await assertSucceeds(setDoc(streakRef(db(UID)), streak(5, 5, today)));
  });

  it('allows +1 after a gap of missed days, keeping a higher best', async () => {
    await seedStreak(streak(4, 10, today - 5));
    await assertSucceeds(setDoc(streakRef(db(UID)), streak(5, 10, today)));
  });

  it('rejects a second increment on the same day', async () => {
    await seedStreak(streak(4, 4, today));
    await assertFails(setDoc(streakRef(db(UID)), streak(5, 5, today)));
  });

  it('rejects jumping by more than one', async () => {
    await seedStreak(streak(4, 4, today - 1));
    await assertFails(setDoc(streakRef(db(UID)), streak(6, 6, today)));
  });

  it('rejects a wrong best value', async () => {
    await seedStreak(streak(4, 4, today - 1));
    await assertFails(setDoc(streakRef(db(UID)), streak(5, 99, today)));
  });

  it('allows a reset that keeps best', async () => {
    await seedStreak(streak(8, 12, today));
    await assertSucceeds(setDoc(streakRef(db(UID)), streak(0, 12, null)));
  });

  it('rejects a reset that rewrites best', async () => {
    await seedStreak(streak(8, 12, today));
    await assertFails(setDoc(streakRef(db(UID)), streak(0, 50, null)));
  });

  it('migrates a legacy doc that has no lastCheckInDay', async () => {
    await seedStreak({ currentDays: 7, bestDays: 7, lastCheckInDate: '2026-11-27', updatedAtMs: 1 });
    await assertSucceeds(setDoc(streakRef(db(UID)), streak(8, 8, today)));
  });

  it('rejects unknown fields', async () => {
    await assertFails(
      setDoc(streakRef(db(UID)), { ...streak(1, 1, today), note: 'secret' }),
    );
  });

  it('blocks reading or writing another user streak', async () => {
    await seedStreak(streak(3, 3, today), OTHER);
    await assertFails(getDoc(streakRef(db(UID), OTHER)));
    await assertFails(setDoc(streakRef(db(UID), OTHER), streak(4, 4, today + 1)));
  });
});

describe('leaderboard entry', () => {
  it('publishes the saved preset on an existing entry even if its score is stale', async () => {
    await seedStreak(streak(9, 20, today - 1));
    const firestore = db(UID);
    await assertSucceeds(setDoc(entryRef(firestore), entry(UID, 9, 20)));
    await assertSucceeds(setDoc(streakRef(firestore), streak(10, 20, today)));

    const batch = writeBatch(firestore);
    batch.set(avatarRef(firestore), preset);
    batch.update(entryRef(firestore), { avatar: preset });
    await assertSucceeds(batch.commit());
    await assertSucceeds(getDoc(entryRef(db(OTHER))));
    await assertFails(getDoc(avatarRef(db(OTHER))));
  });

  it('allows the first entry to include a preset saved before joining', async () => {
    await seedStreak(streak(9, 20, today));
    const firestore = db(UID);
    await assertSucceeds(setDoc(avatarRef(firestore), preset));
    await assertSucceeds(
      setDoc(entryRef(firestore), { ...entry(UID, 9, 20), avatar: preset }),
    );
  });

  it('rejects extra preset fields, unsupported presets and edits to another user avatar', async () => {
    await assertFails(setDoc(avatarRef(db(UID)), { ...preset, uri: 'data:image/jpeg;base64,AAAA' }));
    await assertFails(setDoc(avatarRef(db(UID)), { ...preset, iconId: 'unknown' }));
    await assertFails(setDoc(avatarRef(db(UID), OTHER), preset));
  });

  it('saves and publishes a photo avatar in the same batch', async () => {
    await seedStreak(streak(9, 20, today));
    const firestore = db(UID);
    await assertSucceeds(setDoc(avatarRef(firestore), preset));
    const batch = writeBatch(firestore);
    batch.set(avatarRef(firestore), photo);
    batch.set(entryRef(firestore), { ...entry(UID, 9, 20), avatar: photo });
    await assertSucceeds(batch.commit());
    const published = await assertSucceeds(getDoc(entryRef(db(OTHER))));
    assert.deepEqual(published.data().avatar, photo);
  });

  it('accepts photo URLs from the Storage emulator hosts', async () => {
    const firestore = db(UID);
    for (const host of ['localhost', '127.0.0.1', '10.0.2.2']) {
      await assertSucceeds(setDoc(avatarRef(firestore), {
        photoUrl: `http://${host}:9199${photoPath(UID)}abc-123`,
      }));
    }
  });

  it('requires a photo URL for the exact owner folder', async () => {
    await assertFails(setDoc(avatarRef(db(UID)), { photoUrl: photoUrl(OTHER) }));
    const uid = 'alice.123';
    await assertFails(setDoc(avatarRef(db(uid), uid), { photoUrl: photoUrl('aliceX123') }));
    await assertSucceeds(setDoc(avatarRef(db(uid), uid), { photoUrl: photoUrl(uid) }));
  });

  it('rejects non-Storage URLs and extra photo avatar fields', async () => {
    const avatar = avatarRef(db(UID));
    await assertFails(setDoc(avatar, { photoUrl: `https://example.com${photoPath(UID)}abc-123` }));
    await assertFails(setDoc(avatar, { ...preset, ...photo }));
  });

  it('accepts 512-character photo URLs and rejects longer URLs', async () => {
    const avatar = avatarRef(db(UID));
    const url = photoUrl().padEnd(512, 'a');
    await assertSucceeds(setDoc(avatar, { photoUrl: url }));
    await assertFails(setDoc(avatar, { photoUrl: `${url}a` }));
  });

  it('rejects publishing a photo that differs from the saved avatar', async () => {
    await seedStreak(streak(9, 20, today));
    const firestore = db(UID);
    await assertSucceeds(setDoc(avatarRef(firestore), photo));
    await assertSucceeds(setDoc(entryRef(firestore), { ...entry(UID, 9, 20), avatar: photo }));
    await assertFails(updateDoc(entryRef(firestore), {
      avatar: { photoUrl: `${photoUrl()}-different` },
    }));
  });

  it('rejects publishing a different avatar or changing the score with an avatar edit', async () => {
    await seedStreak(streak(9, 20, today));
    const firestore = db(UID);
    await assertSucceeds(setDoc(avatarRef(firestore), preset));
    await assertSucceeds(setDoc(entryRef(firestore), entry(UID, 9, 20)));
    await assertFails(updateDoc(entryRef(firestore), { avatar: { ...preset, iconId: 'bird' } }));
    await assertFails(updateDoc(entryRef(firestore), { avatar: preset, currentDays: 999 }));
  });

  it('allows publishing numbers that match the stored streak', async () => {
    await seedStreak(streak(9, 20, today));
    await assertSucceeds(setDoc(entryRef(db(UID)), entry(UID, 9, 20)));
  });

  it('allows check-in and entry in one batch (getAfter)', async () => {
    await seedStreak(streak(9, 20, today - 1));
    const firestore = db(UID);
    const batch = writeBatch(firestore);
    batch.set(streakRef(firestore), streak(10, 20, today));
    batch.set(entryRef(firestore), entry(UID, 10, 20));
    await assertSucceeds(batch.commit());
  });

  it('rejects numbers that do not match the stored streak', async () => {
    await seedStreak(streak(9, 20, today));
    await assertFails(setDoc(entryRef(db(UID)), entry(UID, 900, 900)));
  });

  it('rejects publishing without a stored streak', async () => {
    await assertFails(setDoc(entryRef(db(UID)), entry(UID, 0, 0)));
  });

  it('rejects writing another user entry', async () => {
    await seedStreak(streak(9, 20, today), OTHER);
    await assertFails(setDoc(entryRef(db(UID), OTHER), entry(OTHER, 9, 20)));
  });

  it('rejects a custom handle or extra (PII) fields', async () => {
    await seedStreak(streak(9, 20, today));
    await assertFails(
      setDoc(entryRef(db(UID)), { ...entry(UID, 9, 20), handle: 'Alice Smith' }),
    );
    await assertFails(
      setDoc(entryRef(db(UID)), { ...entry(UID, 9, 20), email: 'a@example.com' }),
    );
  });

  it('rejects a client-chosen updatedAt', async () => {
    await seedStreak(streak(9, 20, today));
    await assertFails(
      setDoc(entryRef(db(UID)), { ...entry(UID, 9, 20), updatedAt: new Date(0) }),
    );
  });

  it('lets signed-in users read, not anonymous visitors', async () => {
    await assertSucceeds(getDoc(entryRef(db(OTHER))));
    await assertFails(getDoc(entryRef(env.unauthenticatedContext().firestore())));
  });

  it('lets a user remove only their own entry', async () => {
    await assertSucceeds(deleteDoc(entryRef(db(UID))));
    await assertFails(deleteDoc(entryRef(db(UID), OTHER)));
  });
});
