import {getFirestore} from "firebase-admin/firestore";
import {onDocumentWritten} from "firebase-functions/v2/firestore";
import {processStreakEvent} from "../services/challengeAwards";
import {classifyStreakChange} from "../services/challenges";
import {recordCheckInStats} from "../services/statsUpdates";

/**
 * Advances joined challenges and the monthly / reliability stats when the
 * (rule-validated) streak changes. The
 * streak doc only ever moves by a +1 check-in per day or a reset, so it is the
 * one signal the server can trust for awarding points.
 */
export const onStreakWrittenAdvanceChallenges = onDocumentWritten(
  "users/{uid}/streaks/current",
  async (event) => {
    const streakEvent = classifyStreakChange(
      event.data?.before.data(),
      event.data?.after.data(),
    );
    if (!streakEvent) return;

    const parsed = Date.parse(event.time);
    const db = getFirestore();
    const uid = event.params.uid;
    await Promise.all([
      processStreakEvent(
        db, uid, streakEvent, Number.isNaN(parsed) ? Date.now() : parsed,
      ),
      streakEvent.kind === "checkIn" ?
        recordCheckInStats(db, uid, streakEvent.day) :
        Promise.resolve(null),
    ]);
  },
);
