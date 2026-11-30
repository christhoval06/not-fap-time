import {FieldValue, Firestore} from "firebase-admin/firestore";

/**
 * Friendships are mutual and stored on both sides:
 *   users/{uid}/friends/{friendUid}  { since }       server-written only
 *   friendRequests/{from}_{to}       { from, to, fromHandle, createdAt }
 * Requests are created/cancelled/declined by clients under rules; accepting
 * and unfriending need writes to two users, so they run here.
 */

export const MAX_FRIENDS = 200;
export const UID_PATTERN = /^[A-Za-z0-9]{1,128}$/;

export type AcceptFriendError = "not-found" | "friend-limit";

/**
 * Accepts the request {fromUid} -> {toUid} and makes them friends.
 * @param {Firestore} db Firestore instance.
 * @param {string} toUid The caller (the request's recipient).
 * @param {string} fromUid Who sent the request.
 * @return {Promise<null | AcceptFriendError>} null on success.
 */
export async function acceptFriendRequest(
  db: Firestore,
  toUid: string,
  fromUid: string,
): Promise<null | AcceptFriendError> {
  const requests = db.collection("friendRequests");
  const requestRef = requests.doc(`${fromUid}_${toUid}`);
  const reverseRef = requests.doc(`${toUid}_${fromUid}`);
  const users = db.collection("users");
  const toFriends = users.doc(toUid).collection("friends");
  const fromFriends = users.doc(fromUid).collection("friends");

  return db.runTransaction(async (tx) => {
    const requestSnap = await tx.get(requestRef);
    if (!requestSnap.exists || requestSnap.get("to") !== toUid) {
      return "not-found" as const;
    }
    const [toCount, fromCount] = await Promise.all([
      tx.get(toFriends.count()),
      tx.get(fromFriends.count()),
    ]);
    if (
      toCount.data().count >= MAX_FRIENDS ||
      fromCount.data().count >= MAX_FRIENDS
    ) {
      return "friend-limit" as const;
    }
    const since = FieldValue.serverTimestamp();
    tx.set(toFriends.doc(fromUid), {since});
    tx.set(fromFriends.doc(toUid), {since});
    tx.delete(requestRef);
    tx.delete(reverseRef);
    return null;
  });
}

/**
 * Ends a friendship on both sides. Idempotent.
 * @param {Firestore} db Firestore instance.
 * @param {string} uid The caller.
 * @param {string} friendUid The friend to remove.
 * @return {Promise<void>} Resolves when done.
 */
export async function removeFriend(
  db: Firestore,
  uid: string,
  friendUid: string,
): Promise<void> {
  const users = db.collection("users");
  const batch = db.batch();
  batch.delete(users.doc(uid).collection("friends").doc(friendUid));
  batch.delete(users.doc(friendUid).collection("friends").doc(uid));
  await batch.commit();
}
