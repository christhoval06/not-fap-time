// Firestore rules tests for the encrypted squad feed.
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
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

const OWNER = 'owner111';
const MEMBER = 'member222';
const OTHER = 'member333';
const OUTSIDER = 'outsider444';
const GROUP = 'spartans';

let env;

const memberToken = {
  firebase: { sign_in_provider: 'apple.com', identities: { 'apple.com': ['1234'] } },
};
const db = (uid) => env.authenticatedContext(uid, memberToken).firestore();
const seed = (fn) => env.withSecurityRulesDisabled((ctx) => fn(ctx.firestore()));

const postRef = (f, id = 'p1') => doc(f, 'groups', GROUP, 'posts', id);
const reactionRef = (f, uid, post = 'p1') =>
  doc(f, 'groups', GROUP, 'posts', post, 'reactions', uid);
const commentRef = (f, id = 'c1') =>
  doc(f, 'groups', GROUP, 'posts', 'p1', 'comments', id);
const encrypted = (authorId, extra = {}) => ({
  authorId,
  ciphertext: 'AAAAciphertextAAAA',
  keyVersion: 2,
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
  await seed((f) =>
    setDoc(doc(f, 'groups', GROUP), {
      name: 'Spartans',
      memberIds: [OWNER, MEMBER, OTHER],
      createdBy: OWNER,
      keyVersion: 2,
    }),
  );
});

const seedPost = (authorId = MEMBER) =>
  seed((f) => setDoc(postRef(f), { ...encrypted(authorId), createdAt: new Date() }));

describe('posts', () => {
  it('lets members post ciphertext with the current key version', async () => {
    await assertSucceeds(setDoc(postRef(db(MEMBER)), encrypted(MEMBER)));
    await assertSucceeds(
      getDocs(query(collection(db(OTHER), 'groups', GROUP, 'posts'), orderBy('createdAt', 'desc'), limit(20))),
    );
  });

  it('keeps outsiders out', async () => {
    await seedPost();
    await assertFails(setDoc(postRef(db(OUTSIDER), 'p2'), encrypted(OUTSIDER)));
    await assertFails(getDoc(postRef(db(OUTSIDER))));
  });

  it('rejects plaintext fields, spoofed authors, old keys, client times and counts', async () => {
    const f = db(MEMBER);
    await assertFails(setDoc(postRef(f), encrypted(MEMBER, { text: 'plaintext!' })));
    await assertFails(setDoc(postRef(f), encrypted(OTHER)));
    await assertFails(setDoc(postRef(f), encrypted(MEMBER, { keyVersion: 1 })));
    await assertFails(setDoc(postRef(f), encrypted(MEMBER, { createdAt: new Date(0) })));
    await assertFails(setDoc(postRef(f), encrypted(MEMBER, { reactionCount: 999 })));
    await assertFails(setDoc(postRef(f), encrypted(MEMBER, { ciphertext: '' })));
    await assertFails(setDoc(postRef(f), encrypted(MEMBER, { ciphertext: 'x'.repeat(204801) })));
  });

  it('never allows edits, including the counts', async () => {
    await seedPost();
    await assertFails(updateDoc(postRef(db(MEMBER)), { ciphertext: 'changed' }));
    await assertFails(updateDoc(postRef(db(MEMBER)), { reactionCount: 50 }));
  });

  it('can be deleted by its author or the squad owner only', async () => {
    await seedPost();
    await assertFails(deleteDoc(postRef(db(OTHER))));
    await assertSucceeds(deleteDoc(postRef(db(MEMBER))));
    await seedPost();
    await assertSucceeds(deleteDoc(postRef(db(OWNER))));
  });
});

describe('reactions', () => {
  it('one per member, under their own uid, removable only by them', async () => {
    await seedPost();
    await assertSucceeds(setDoc(reactionRef(db(OTHER), OTHER), { createdAt: serverTimestamp() }));
    await assertFails(setDoc(reactionRef(db(OTHER), MEMBER), { createdAt: serverTimestamp() }));
    await assertFails(setDoc(reactionRef(db(OTHER), OTHER), { createdAt: serverTimestamp() }));
    await assertFails(deleteDoc(reactionRef(db(MEMBER), OTHER)));
    await assertSucceeds(deleteDoc(reactionRef(db(OTHER), OTHER)));
    await assertFails(setDoc(reactionRef(db(OUTSIDER), OUTSIDER), { createdAt: serverTimestamp() }));
    await assertFails(
      setDoc(reactionRef(db(MEMBER), MEMBER), { createdAt: serverTimestamp(), emoji: 'x' }),
    );
  });
});

describe('comments', () => {
  it('are encrypted, size-limited and deletable by author or owner', async () => {
    await seedPost();
    await assertSucceeds(setDoc(commentRef(db(OTHER)), encrypted(OTHER)));
    await assertFails(setDoc(commentRef(db(OTHER), 'c2'), encrypted(OTHER, { ciphertext: 'x'.repeat(8193) })));
    await assertFails(setDoc(commentRef(db(OTHER), 'c3'), encrypted(MEMBER)));
    await assertFails(setDoc(commentRef(db(OUTSIDER), 'c4'), encrypted(OUTSIDER)));
    await assertFails(getDoc(commentRef(db(OUTSIDER))));
    await assertFails(deleteDoc(commentRef(db(MEMBER))));
    await assertSucceeds(deleteDoc(commentRef(db(OWNER))));
  });
});
