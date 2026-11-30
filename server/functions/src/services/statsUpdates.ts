import {FieldValue, Firestore} from "firebase-admin/firestore";
import {applyCheckInToStats, parseStats, UserStats} from "./stats";

/**
 * Applies a verified check-in to users/{uid}/stats/summary and mirrors the
 * monthly numbers onto leaderboard/{uid} when the user is on the board.
 * @param {Firestore} db Firestore instance.
 * @param {string} uid The user who checked in.
 * @param {number} day The check-in's epoch day.
 * @return {Promise<UserStats | null>} New stats, or null if unchanged.
 */
export async function recordCheckInStats(
  db: Firestore,
  uid: string,
  day: number,
): Promise<UserStats | null> {
  const statsRef = db.collection("users").doc(uid)
    .collection("stats").doc("summary");
  const entryRef = db.collection("leaderboard").doc(uid);

  return db.runTransaction(async (tx) => {
    const [statsSnap, entrySnap] = await tx.getAll(statsRef, entryRef);
    const {next, changed} = applyCheckInToStats(
      parseStats(statsSnap.data()), day,
    );
    if (!changed) return null;
    tx.set(statsRef, {...next, updatedAt: FieldValue.serverTimestamp()});
    if (entrySnap.exists && next.monthKey !== null) {
      tx.update(entryRef, {
        monthKey: next.monthKey,
        monthlyGain: next.monthlyGain,
      });
    }
    return next;
  });
}
