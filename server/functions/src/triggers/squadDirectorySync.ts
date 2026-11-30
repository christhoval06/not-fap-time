import {getFirestore} from "firebase-admin/firestore";
import {onDocumentWritten} from "firebase-functions/v2/firestore";
import {syncListing} from "../services/squadDirectory";

/** Keeps a public squad listing in step with its group: name, member count
 * and sprint; removes the listing when the group is deleted. */
export const onGroupWrittenSyncDirectory = onDocumentWritten(
  "groups/{groupId}",
  async (event) => {
    await syncListing(
      getFirestore(), event.params.groupId, event.data?.after.data(),
    );
  },
);
