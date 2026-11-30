import {FieldValue, Firestore} from "firebase-admin/firestore";
import {
  computeSquadStats,
  SquadProfileInput,
  searchTokens,
  Sprint,
} from "./squads";
import {MAX_GROUP_MEMBERS} from "./invites";

export type SquadError =
  | "not-found"
  | "not-owner"
  | "not-public"
  | "request-not-found"
  | "full";

interface GroupData {
  name?: unknown;
  memberIds?: unknown;
  createdBy?: unknown;
  sprint?: unknown;
}

const memberIdsOf = (group: GroupData | undefined): string[] =>
  Array.isArray(group?.memberIds) ?
    (group.memberIds as unknown[]).filter(
      (id): id is string => typeof id === "string",
    ) :
    [];

const nameOf = (group: GroupData | undefined): string =>
  typeof group?.name === "string" ? group.name : "";

/**
 * The public fields derived from the private group doc. Kept in sync by the
 * onGroupWrittenSyncDirectory trigger.
 * @param {GroupData} group Group data.
 * @param {string[]} tags Listed tags.
 * @param {string} focusArea Listed focus area.
 * @return {Record<string, unknown>} Fields to merge into the listing.
 */
export function mirroredGroupFields(
  group: GroupData,
  tags: string[],
  focusArea: string,
): Record<string, unknown> {
  const name = nameOf(group);
  return {
    name,
    ownerUid: typeof group.createdBy === "string" ? group.createdBy : null,
    memberCount: memberIdsOf(group).length,
    sprint: group.sprint ?? null,
    searchTokens: searchTokens(name, tags, focusArea),
  };
}

/**
 * Lists a squad publicly, or updates its listing. Owner only.
 * @param {Firestore} db Firestore.
 * @param {string} uid Caller.
 * @param {string} groupId Group.
 * @param {SquadProfileInput} profile Validated profile.
 * @return {Promise<SquadError | null>} null on success.
 */
export async function publishSquad(
  db: Firestore,
  uid: string,
  groupId: string,
  profile: SquadProfileInput,
): Promise<SquadError | null> {
  const groupRef = db.collection("groups").doc(groupId);
  const listingRef = db.collection("squadDirectory").doc(groupId);
  return db.runTransaction(async (tx) => {
    const [groupSnap, listingSnap] = await tx.getAll(groupRef, listingRef);
    if (!groupSnap.exists) return "not-found" as const;
    const group = groupSnap.data() as GroupData;
    if (group.createdBy !== uid) return "not-owner" as const;
    tx.set(listingRef, {
      ...profile,
      ...mirroredGroupFields(group, profile.tags, profile.focusArea),
      ...(listingSnap.exists ?
        {} :
        {createdAt: FieldValue.serverTimestamp()}),
      updatedAt: FieldValue.serverTimestamp(),
    }, {merge: true});
    return null;
  });
}

/**
 * Removes the public listing and its pending join requests. Owner only.
 * @param {Firestore} db Firestore.
 * @param {string} uid Caller.
 * @param {string} groupId Group.
 * @return {Promise<SquadError | null>} null on success.
 */
export async function unpublishSquad(
  db: Firestore,
  uid: string,
  groupId: string,
): Promise<SquadError | null> {
  const groupSnap = await db.collection("groups").doc(groupId).get();
  if (!groupSnap.exists) return "not-found";
  if (groupSnap.get("createdBy") !== uid) return "not-owner";
  const requests = await db.collection("squadJoinRequests")
    .where("groupId", "==", groupId).get();
  const batch = db.batch();
  batch.delete(db.collection("squadDirectory").doc(groupId));
  requests.docs.forEach((snap) => batch.delete(snap.ref));
  await batch.commit();
  return null;
}

/**
 * Approves a join request: adds the requester to the group. Owner only.
 * The new member receives the group key from any member device's next key
 * sync (SyncGroupKeysUseCase), as with invites.
 * @param {Firestore} db Firestore.
 * @param {string} uid Caller (owner).
 * @param {string} groupId Group.
 * @param {string} requesterUid Who asked to join.
 * @return {Promise<SquadError | null>} null on success.
 */
export async function approveJoinRequest(
  db: Firestore,
  uid: string,
  groupId: string,
  requesterUid: string,
): Promise<SquadError | null> {
  const groupRef = db.collection("groups").doc(groupId);
  const requestRef = db.collection("squadJoinRequests")
    .doc(`${groupId}_${requesterUid}`);
  return db.runTransaction(async (tx) => {
    const [groupSnap, requestSnap] = await tx.getAll(groupRef, requestRef);
    if (!groupSnap.exists) return "not-found" as const;
    const group = groupSnap.data() as GroupData;
    if (group.createdBy !== uid) return "not-owner" as const;
    if (!requestSnap.exists) return "request-not-found" as const;
    const memberIds = memberIdsOf(group);
    if (!memberIds.includes(requesterUid)) {
      if (memberIds.length >= MAX_GROUP_MEMBERS) return "full" as const;
      tx.update(groupRef, {memberIds: FieldValue.arrayUnion(requesterUid)});
    }
    tx.delete(requestRef);
    return null;
  });
}

/**
 * Starts (or restarts) the squad's sprint. Owner only.
 * @param {Firestore} db Firestore.
 * @param {string} uid Caller.
 * @param {string} groupId Group.
 * @param {Sprint | null} sprint Validated sprint, or null to end it.
 * @return {Promise<SquadError | null>} null on success.
 */
export async function setSprint(
  db: Firestore,
  uid: string,
  groupId: string,
  sprint: Sprint | null,
): Promise<SquadError | null> {
  const groupRef = db.collection("groups").doc(groupId);
  return db.runTransaction(async (tx) => {
    const groupSnap = await tx.get(groupRef);
    if (!groupSnap.exists) return "not-found" as const;
    if (groupSnap.get("createdBy") !== uid) return "not-owner" as const;
    tx.update(groupRef, {sprint: sprint ?? FieldValue.delete()});
    return null;
  });
}

/**
 * Mirrors a group change onto its public listing, if it has one.
 * @param {Firestore} db Firestore.
 * @param {string} groupId Group.
 * @param {GroupData | undefined} group Group after the write (undefined if
 *   deleted).
 * @return {Promise<void>} Resolves when done.
 */
export async function syncListing(
  db: Firestore,
  groupId: string,
  group: GroupData | undefined,
): Promise<void> {
  const listingRef = db.collection("squadDirectory").doc(groupId);
  await db.runTransaction(async (tx) => {
    const listingSnap = await tx.get(listingRef);
    if (!listingSnap.exists) return;
    if (!group) {
      tx.delete(listingRef);
      return;
    }
    const tags = Array.isArray(listingSnap.get("tags")) ?
      listingSnap.get("tags") as string[] :
      [];
    const focusArea = String(listingSnap.get("focusArea") ?? "general");
    tx.update(listingRef, mirroredGroupFields(group, tags, focusArea));
  });
}

/**
 * Recomputes members-only stats for every group and mirrors them onto public
 * listings. Squads under 3 members get no stats.
 * @param {Firestore} db Firestore.
 * @param {number} nowMs Server time.
 * @return {Promise<number>} Groups processed.
 */
export async function refreshAllSquadStats(
  db: Firestore,
  nowMs: number,
): Promise<number> {
  const utcToday = Math.floor(nowMs / 86_400_000);
  const groups = await db.collection("groups").select("memberIds").get();
  for (const groupSnap of groups.docs) {
    const memberIds = memberIdsOf(groupSnap.data());
    const streakSnaps = memberIds.length ?
      await db.getAll(...memberIds.map((id) =>
        db.collection("users").doc(id).collection("streaks").doc("current"))) :
      [];
    const stats = computeSquadStats(
      streakSnaps.map((snap) => snap.data()), utcToday,
    );
    const statsRef = groupSnap.ref.collection("stats").doc("summary");
    const listingRef = db.collection("squadDirectory").doc(groupSnap.id);
    const listing = await listingRef.get();
    const batch = db.batch();
    if (stats) {
      batch.set(statsRef, {...stats, updatedAt: FieldValue.serverTimestamp()});
    } else {
      batch.delete(statsRef);
    }
    if (listing.exists) {
      batch.update(listingRef, stats ?
        {avgStreak: stats.avgStreak, cleanTodayPct: stats.cleanTodayPct} :
        {avgStreak: FieldValue.delete(), cleanTodayPct: FieldValue.delete()});
    }
    await batch.commit();
  }
  return groups.size;
}
