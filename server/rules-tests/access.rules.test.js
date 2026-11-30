// Firestore rules tests: only Apple/Google members get in; guests and
// signed-out visitors are denied everywhere.
// Run: cd server/rules-tests && npm test   (starts the Firestore emulator)
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { addDoc, collection, doc, getDoc, setDoc } from 'firebase/firestore';

const UID = 'alice123';
const KEY_ID = 'a'.repeat(32);
const today = Math.floor(Date.now() / 86_400_000);

let env;

const tokens = {
  apple: { firebase: { sign_in_provider: 'apple.com', identities: { 'apple.com': ['1'] } } },
  google: { firebase: { sign_in_provider: 'google.com', identities: { 'google.com': ['1'] } } },
  // A guest from an older app version that later linked Google keeps access.
  linkedGuest: { firebase: { sign_in_provider: 'anonymous', identities: { 'google.com': ['1'] } } },
  anonymous: { firebase: { sign_in_provider: 'anonymous', identities: {} } },
  // Email/password is not offered by the app and is not a member provider.
  password: { firebase: { sign_in_provider: 'password', identities: { email: ['a@b.c'] } } },
};

const as = (token) => env.authenticatedContext(UID, token).firestore();
const signedOut = () => env.unauthenticatedContext().firestore();

/** One read or write per area of the app. */
const actions = {
  'create own streak': (db) =>
    setDoc(doc(db, 'users', UID, 'streaks', 'current'), {
      currentDays: 1,
      bestDays: 1,
      lastCheckInDate: '2026-11-29',
      lastCheckInDay: today,
      updatedAtMs: 1,
    }),
  'read own calendar log': (db) => getDoc(doc(db, 'users', UID, 'calendarLogs', 'd1')),
  'save own avatar': (db) =>
    setDoc(doc(db, 'users', UID, 'profile', 'avatar'), { iconId: 'moon', toneId: 'primary' }),
  'read the leaderboard': (db) => getDoc(doc(db, 'leaderboard', 'someone')),
  'read a public key': (db) => getDoc(doc(db, 'users', 'someone', 'devices', KEY_ID)),
  'create a group': (db) =>
    addDoc(collection(db, 'groups'), {
      name: 'Circle',
      memberIds: [UID],
      createdBy: UID,
      keyVersion: 1,
      keyBootstrapKeyId: KEY_ID,
      createdAtMs: 1,
    }),
};

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notfap',
    firestore: { rules: readFileSync('../rules/firestore.rules', 'utf8') },
  });
});

after(() => env.cleanup());
beforeEach(() => env.clearFirestore());

for (const [name, action] of Object.entries(actions)) {
  describe(name, () => {
    for (const member of ['apple', 'google', 'linkedGuest']) {
      it(`allows a ${member} member`, async () => {
        await assertSucceeds(action(as(tokens[member])));
      });
    }
    for (const visitor of ['anonymous', 'password']) {
      it(`denies a ${visitor} user`, async () => {
        await assertFails(action(as(tokens[visitor])));
      });
    }
    it('denies a signed-out visitor', async () => {
      await assertFails(action(signedOut()));
    });
  });
}
