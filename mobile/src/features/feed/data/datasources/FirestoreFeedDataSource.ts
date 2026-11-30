import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
} from '@react-native-firebase/firestore';
import { PresetAvatarModel } from '@features/profile/data/models/PresetAvatarModel';
import { FEED_PAGE_SIZE } from '../../domain/entities/FeedEntry';
import type { FeedCursor } from '../../domain/repository/FeedRepository';
import { FeedSnapshotModel } from '../models/FeedSnapshotModel';
import type { EncryptedFeedWrite, FeedDataSource } from './FeedDataSource';

const postsPath = (groupId: string) =>
  collection(getFirestore(), 'groups', groupId, 'posts');
const postPath = (groupId: string, postId: string) =>
  doc(postsPath(groupId), postId);
const commentsPath = (groupId: string, postId: string) =>
  collection(postPath(groupId, postId), 'comments');
const reactionPath = (groupId: string, postId: string, uid: string) =>
  doc(collection(postPath(groupId, postId), 'reactions'), uid);

export class FirestoreFeedDataSource implements FeedDataSource {
  async group(groupId: string, fromServer = false) {
    const ref = doc(getFirestore(), 'groups', groupId);
    const raw = (
      await (fromServer ? getDocFromServer(ref) : getDoc(ref))
    ).data();
    if (!raw) return null;
    return {
      id: groupId,
      name: typeof raw.name === 'string' ? raw.name : '',
      createdBy: typeof raw.createdBy === 'string' ? raw.createdBy : null,
      keyVersion: typeof raw.keyVersion === 'number' ? raw.keyVersion : -1,
    };
  }

  async posts(groupId: string, cursor?: FeedCursor) {
    const ref = postsPath(groupId);
    const snapshot = await getDocs(
      query(
        ref,
        orderBy('createdAt', 'desc'),
        limit(FEED_PAGE_SIZE),
        ...(cursor ? [startAfter(cursor.token)] : []),
      ),
    );
    return {
      rows: snapshot.docs.map(row =>
        FeedSnapshotModel.toEntity(
          row.id,
          row.data({ serverTimestamps: 'estimate' }),
        ),
      ),
      next:
        snapshot.size === FEED_PAGE_SIZE
          ? { token: snapshot.docs[snapshot.size - 1] }
          : undefined,
    };
  }

  async post(groupId: string, postId: string) {
    const snapshot = await getDoc(postPath(groupId, postId));
    const data = snapshot.data({ serverTimestamps: 'estimate' });
    return data ? FeedSnapshotModel.toEntity(snapshot.id, data) : null;
  }

  async comments(groupId: string, postId: string) {
    const snapshot = await getDocs(
      query(commentsPath(groupId, postId), orderBy('createdAt', 'asc')),
    );
    return snapshot.docs.map(row =>
      FeedSnapshotModel.toEntity(
        row.id,
        row.data({ serverTimestamps: 'estimate' }),
      ),
    );
  }

  async author(uid: string) {
    const raw = (await getDoc(doc(getFirestore(), 'leaderboard', uid))).data();
    if (!raw) return undefined;
    return {
      handle:
        typeof raw.handle === 'string' && raw.handle.trim()
          ? raw.handle.trim()
          : undefined,
      avatar: PresetAvatarModel.fromRaw(raw.avatar) ?? undefined,
    };
  }

  async create(groupId: string, fields: EncryptedFeedWrite, postId?: string) {
    await addDoc(postId ? commentsPath(groupId, postId) : postsPath(groupId), {
      authorId: fields.authorId,
      ciphertext: fields.ciphertext,
      keyVersion: fields.keyVersion,
      createdAt: serverTimestamp(),
    });
  }

  async remove(groupId: string, postId: string, commentId?: string) {
    await deleteDoc(
      commentId
        ? doc(commentsPath(groupId, postId), commentId)
        : postPath(groupId, postId),
    );
  }

  async hasReaction(
    groupId: string,
    postId: string,
    uid: string,
    fromServer = false,
  ) {
    const ref = reactionPath(groupId, postId, uid);
    return (await (fromServer ? getDocFromServer(ref) : getDoc(ref))).exists();
  }

  async writeReaction(
    groupId: string,
    postId: string,
    uid: string,
    reacted: boolean,
  ) {
    const ref = reactionPath(groupId, postId, uid);
    if (reacted) await setDoc(ref, { createdAt: serverTimestamp() });
    else await deleteDoc(ref);
  }
}
