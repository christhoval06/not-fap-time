import {FieldValue, Firestore} from "firebase-admin/firestore";
import {
  applyDailyLog,
  applyStreakEvent,
  DailyLogRejection,
  parseChallenge,
  parseProgress,
  StreakEvent,
} from "./challenges";

export interface ProcessResult {
  /** Challenge ids whose progress changed. */
  updated: string[];
  /** Points awarded by this event, in total. */
  awarded: number;
}

/**
 * Applies one streak event to every challenge the user has joined and awards
 * points for the ones it completes. Each challenge is its own transaction, and
 * a ledger doc per challenge makes every payout happen at most once, even when
 * the trigger is delivered twice.
 *
 * Writes (Admin SDK, rules bypassed; clients can only read these):
 *   users/{uid}/challengeProgress/{id}  progress, status, lastCountedDay
 *   users/{uid}/pointsLedger/{id}       { points, awardedAt }
 *   users/{uid}/points/summary          { total, updatedAt }
 *   leaderboard/{uid}.points            only if the user is on the board
 *
 * @param {Firestore} db Firestore instance.
 * @param {string} uid The user whose streak changed.
 * @param {StreakEvent} event What happened.
 * @param {number} eventTimeMs When it happened.
 * @return {Promise<ProcessResult>} What changed.
 */
export async function processStreakEvent(
  db: Firestore,
  uid: string,
  event: StreakEvent,
  eventTimeMs: number,
): Promise<ProcessResult> {
  const userRef = db.collection("users").doc(uid);
  const joined = await userRef.collection("challengeProgress").get();
  const candidates = joined.docs.filter(
    (snap) => snap.get("status") !== "completed",
  );

  const result: ProcessResult = {updated: [], awarded: 0};
  for (const candidate of candidates) {
    const challengeId = candidate.id;
    const outcome = await db.runTransaction(async (tx) => {
      const progressRef = candidate.ref;
      const challengeRef = db.collection("challenges").doc(challengeId);
      const ledgerRef = userRef.collection("pointsLedger").doc(challengeId);
      const summaryRef = userRef.collection("points").doc("summary");
      const entryRef = db.collection("leaderboard").doc(uid);

      const [progressSnap, challengeSnap, ledgerSnap, summarySnap, entrySnap] =
        await tx.getAll(
          progressRef, challengeRef, ledgerRef, summaryRef, entryRef,
        );
      if (!progressSnap.exists) return null;
      const challenge = parseChallenge(challengeSnap.data());
      if (!challenge) return null;

      const {next, changed, award} = applyStreakEvent(
        parseProgress(progressSnap.data()),
        challenge,
        event,
        eventTimeMs,
      );
      if (!changed) return null;

      const completed = next.status === "completed";
      tx.update(progressRef, {
        progress: next.progress,
        status: next.status,
        lastCountedDay: next.lastCountedDay,
        ...(completed ? {completedAt: FieldValue.serverTimestamp()} : {}),
      });

      const payout = award > 0 && !ledgerSnap.exists ? award : 0;
      if (payout > 0) {
        const previous = summarySnap.get("total");
        const total = (Number.isInteger(previous) ? previous : 0) + payout;
        tx.create(ledgerRef, {
          points: payout,
          awardedAt: FieldValue.serverTimestamp(),
        });
        tx.set(summaryRef, {total, updatedAt: FieldValue.serverTimestamp()});
        if (entrySnap.exists) {
          tx.update(entryRef, {points: total});
        }
      }
      return payout;
    });

    if (outcome !== null) {
      result.updated.push(challengeId);
      result.awarded += outcome;
    }
  }
  return result;
}

export interface DailyLogResult {
  /** Points for the day plus any completion bonus. */
  awarded: number;
  bonus: number;
  /** New points total. */
  total: number;
  progress: number;
  status: "active" | "completed";
}

export type DailyLogError = DailyLogRejection | "not-joined" | "not-found";

/**
 * Claims "done today" on a daily habit challenge and pays its points.
 *
 * Extra writes besides those of processStreakEvent:
 *   users/{uid}/dailyPoints/{day}  { total, claimed: [challengeId] }
 * which caps habit points per day and remembers claims even if the user
 * leaves and rejoins a challenge.
 *
 * @param {Firestore} db Firestore instance.
 * @param {string} uid The caller.
 * @param {string} challengeId The daily challenge.
 * @param {number} day The caller's local epoch day.
 * @param {number} nowMs Server time.
 * @return {Promise<DailyLogResult | DailyLogError>} Result or rejection.
 */
export async function logDailyChallenge(
  db: Firestore,
  uid: string,
  challengeId: string,
  day: number,
  nowMs: number,
): Promise<DailyLogResult | DailyLogError> {
  const userRef = db.collection("users").doc(uid);
  const progressRef = userRef.collection("challengeProgress").doc(challengeId);
  const challengeRef = db.collection("challenges").doc(challengeId);
  const ledgerRef = userRef.collection("pointsLedger").doc(challengeId);
  const summaryRef = userRef.collection("points").doc("summary");
  const dayRef = userRef.collection("dailyPoints").doc(String(day));
  const entryRef = db.collection("leaderboard").doc(uid);

  return db.runTransaction(async (tx) => {
    const [
      progressSnap, challengeSnap, ledgerSnap, summarySnap, daySnap, entrySnap,
    ] = await tx.getAll(
      progressRef, challengeRef, ledgerRef, summaryRef, dayRef, entryRef,
    );
    const challenge = parseChallenge(challengeSnap.data());
    if (!challenge) return "not-found" as const;
    if (!progressSnap.exists) return "not-joined" as const;

    const claimed: unknown[] = Array.isArray(daySnap.get("claimed")) ?
      daySnap.get("claimed") :
      [];
    const earnedToday = Number.isInteger(daySnap.get("total")) ?
      daySnap.get("total") as number :
      0;
    const outcome = applyDailyLog(
      parseProgress(progressSnap.data()),
      challenge,
      day,
      Math.floor(nowMs / 86_400_000),
      claimed.includes(challengeId),
      earnedToday,
    );
    if (typeof outcome === "string") return outcome;

    const {next, award} = outcome;
    const bonus = outcome.bonus > 0 && !ledgerSnap.exists ? outcome.bonus : 0;
    const previous = summarySnap.get("total");
    const total = (Number.isInteger(previous) ? previous : 0) + award + bonus;
    const completed = next.status === "completed";

    tx.update(progressRef, {
      progress: next.progress,
      status: next.status,
      lastCountedDay: next.lastCountedDay,
      ...(completed ? {completedAt: FieldValue.serverTimestamp()} : {}),
    });
    tx.set(dayRef, {
      total: earnedToday + award,
      claimed: [...claimed, challengeId],
    });
    if (bonus > 0) {
      tx.create(ledgerRef, {
        points: bonus,
        awardedAt: FieldValue.serverTimestamp(),
      });
    }
    tx.set(summaryRef, {total, updatedAt: FieldValue.serverTimestamp()});
    if (entrySnap.exists) {
      tx.update(entryRef, {points: total});
    }
    return {
      awarded: award + bonus,
      bonus,
      total,
      progress: next.progress,
      status: next.status,
    };
  });
}
