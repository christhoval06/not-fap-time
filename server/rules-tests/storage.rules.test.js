import { readFileSync } from 'node:fs';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteObject, getBytes, ref, uploadBytes } from 'firebase/storage';

const UID = 'alice123';
const OTHER = 'bobby456';
const MAX_SIZE = 1024 * 1024;
const jpeg = { contentType: 'image/jpeg' };
const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const path = 'avatars/alice123/photo_01.jpg';
let env;

const avatar = (uid = UID, objectPath = path) => {
  const context = uid === null ? env.unauthenticatedContext() : env.authenticatedContext(uid);
  return ref(context.storage(), objectPath);
};

const seedAvatar = () => env.withSecurityRulesDisabled((context) =>
  uploadBytes(ref(context.storage(), path), bytes, jpeg));

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-notfap',
    storage: { rules: readFileSync('../rules/storage.rules', 'utf8') },
  });
});

after(() => env?.cleanup());
beforeEach(() => env.clearStorage());

describe('avatar Storage objects', () => {
  it('allows the owner to upload a JPEG of exactly 1 MiB', async () => {
    await assertSucceeds(uploadBytes(avatar(), new Uint8Array(MAX_SIZE), jpeg));
  });

  it('denies another user uploading to the owner folder', async () => {
    await assertFails(uploadBytes(avatar(OTHER), bytes, jpeg));
  });

  it('denies the wrong content type', async () => {
    await assertFails(uploadBytes(avatar(), bytes, { contentType: 'image/png' }));
  });

  it('denies uploads over 1 MiB', async () => {
    await assertFails(uploadBytes(avatar(), new Uint8Array(MAX_SIZE + 1), jpeg));
  });

  it('denies invalid filenames and objects outside the avatar path', async () => {
    for (const objectPath of ['avatars/alice123/short.jpg', 'other/alice123/photo_01.jpg']) {
      await assertFails(uploadBytes(avatar(UID, objectPath), bytes, jpeg));
    }
  });

  it('allows signed-in users to read another user’s avatar', async () => {
    await seedAvatar();
    await assertSucceeds(getBytes(avatar(OTHER)));
  });

  it('denies unauthenticated reads', async () => {
    await seedAvatar();
    await assertFails(getBytes(avatar(null)));
  });

  it('allows JPEG replacements by the owner and validates the replacement', async () => {
    await seedAvatar();
    await assertSucceeds(uploadBytes(avatar(), bytes, jpeg));
    await assertFails(uploadBytes(avatar(), bytes, { contentType: 'image/png' }));
    await assertFails(uploadBytes(avatar(OTHER), bytes, jpeg));
  });

  it('allows the owner to delete their avatar', async () => {
    await seedAvatar();
    await assertSucceeds(deleteObject(avatar()));
  });

  it('denies another user deleting the avatar', async () => {
    await seedAvatar();
    await assertFails(deleteObject(avatar(OTHER)));
  });
});
