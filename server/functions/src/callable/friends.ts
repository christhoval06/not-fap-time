import {getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {
  acceptFriendRequest as acceptRequest,
  MAX_FRIENDS,
  removeFriend as remove,
  UID_PATTERN,
} from "../services/friends";
import {requireUid} from "../utils/auth";

/**
 * Reads and validates the other user's uid from callable data.
 * @param {unknown} data Callable data.
 * @param {string} caller The caller uid.
 * @return {string} The other uid.
 */
function otherUid(data: unknown, caller: string): string {
  const uid = (data as {uid?: unknown} | null)?.uid;
  if (typeof uid !== "string" || !UID_PATTERN.test(uid) || uid === caller) {
    throw new HttpsError("invalid-argument", "uid is required");
  }
  return uid;
}

/** Accepts a pending friend request. Input: { uid } of the sender. */
export const acceptFriendRequest = onCall(async (request) => {
  const caller = requireUid(request.auth);
  const fromUid = otherUid(request.data, caller);
  const error = await acceptRequest(getFirestore(), caller, fromUid);
  if (error === "not-found") {
    throw new HttpsError("not-found", "Friend request not found");
  }
  if (error === "friend-limit") {
    throw new HttpsError(
      "resource-exhausted", `Friend limit of ${MAX_FRIENDS} reached`,
    );
  }
  return {uid: fromUid};
});

/** Removes a friend on both sides. Input: { uid } of the friend. */
export const removeFriend = onCall(async (request) => {
  const caller = requireUid(request.auth);
  const friendUid = otherUid(request.data, caller);
  await remove(getFirestore(), caller, friendUid);
  return {uid: friendUid};
});
