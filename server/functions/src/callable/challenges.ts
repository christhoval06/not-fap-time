import {getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {DailyLogError, logDailyChallenge} from "../services/challengeAwards";
import {requireUid} from "../utils/auth";

const ERRORS: Record<DailyLogError, [
  "not-found" | "failed-precondition" | "already-exists" | "resource-exhausted",
  string,
]> = {
  "not-found": ["not-found", "Challenge not found"],
  "not-daily": ["failed-precondition", "Not a daily challenge"],
  "inactive": ["failed-precondition", "Challenge is not active"],
  "out-of-window": ["failed-precondition", "Day is outside the challenge"],
  "completed": ["failed-precondition", "Challenge already completed"],
  "not-joined": ["failed-precondition", "Join the challenge first"],
  "already-logged": ["already-exists", "Already marked done for this day"],
  "daily-cap": ["resource-exhausted", "Daily habit points limit reached"],
};

/**
 * Marks a daily habit challenge done for the caller's current local day.
 * Input: { challengeId: string, day: number } (day = local epoch day).
 */
export const logDailyChallengeDone = onCall(async (request) => {
  const uid = requireUid(request.auth);
  const data = request.data as {challengeId?: unknown; day?: unknown} | null;
  const challengeId = data?.challengeId;
  const day = data?.day;
  if (
    typeof challengeId !== "string" ||
    !/^[A-Za-z0-9_-]{1,64}$/.test(challengeId) ||
    typeof day !== "number" ||
    !Number.isInteger(day)
  ) {
    throw new HttpsError("invalid-argument", "challengeId and day required");
  }

  const result = await logDailyChallenge(
    getFirestore(), uid, challengeId, day, Date.now(),
  );
  if (typeof result === "string") {
    const [code, message] = ERRORS[result];
    throw new HttpsError(code, message, {reason: result});
  }
  return result;
});
