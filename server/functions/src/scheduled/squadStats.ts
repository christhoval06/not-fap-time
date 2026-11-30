import {getFirestore} from "firebase-admin/firestore";
import {onSchedule} from "firebase-functions/v2/scheduler";
import {refreshAllSquadStats} from "../services/squadDirectory";

/** Hourly squad stats: average streak and today's % clean (3+ members). */
export const refreshSquadStats = onSchedule("every 60 minutes", async () => {
  await refreshAllSquadStats(getFirestore(), Date.now());
});
