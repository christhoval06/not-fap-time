import {
  deleteField,
  getDoc,
  getFirestore,
  runTransaction,
  writeBatch,
} from '@react-native-firebase/firestore';
import { FocusTag, isFocusTag } from '../../domain/entities/FocusTag';
import { focusDocument, leaderboardDocument } from './leaderboardDocuments';

export async function readFocusTag(uid: string): Promise<FocusTag | null> {
  const tag = (await getDoc(focusDocument(uid))).data()?.tagId;
  return isFocusTag(tag) ? tag : null;
}

export async function writeFocusTag(uid: string, tag: FocusTag | null) {
  const db = getFirestore();
  const profile = focusDocument(uid);
  const entry = leaderboardDocument(uid);

  type FocusWriter = {
    delete(ref: typeof profile): void;
    set(ref: typeof profile, data: { tagId: FocusTag }): void;
    update(
      ref: typeof entry,
      data: { focusTag: FocusTag | ReturnType<typeof deleteField> },
    ): void;
  };

  function stage(writer: FocusWriter, hasEntry: boolean) {
    if (tag === null) {
      writer.delete(profile);
    } else {
      writer.set(profile, { tagId: tag });
    }
    if (hasEntry) {
      writer.update(entry, { focusTag: tag ?? deleteField() });
    }
  }

  if ((await getDoc(entry)).exists()) {
    const batch = writeBatch(db);
    stage(batch, true);
    await batch.commit();
  } else {
    // First publication may create the entry while this setting is being saved.
    await runTransaction(db, async transaction => {
      const current = await transaction.get(entry);
      stage(transaction, current.exists());
    });
  }
}
