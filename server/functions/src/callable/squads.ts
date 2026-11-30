import {getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {
  approveJoinRequest,
  publishSquad,
  setSprint,
  SquadError,
  unpublishSquad,
} from "../services/squadDirectory";
import {parseSprint, parseSquadProfile} from "../services/squads";
import {UID_PATTERN} from "../services/friends";
import {requireUid} from "../utils/auth";

const ERRORS: Record<SquadError, [
  "not-found" | "permission-denied" | "failed-precondition" |
    "resource-exhausted",
  string,
]> = {
  "not-found": ["not-found", "Squad not found"],
  "not-owner": ["permission-denied", "Only the squad owner can do this"],
  "not-public": ["failed-precondition", "Squad is not public"],
  "request-not-found": ["not-found", "Join request not found"],
  "full": ["resource-exhausted", "Squad is full"],
};

/**
 * Throws the HttpsError for a squad error, if any.
 * @param {SquadError | null} error Result of a squad operation.
 */
function check(error: SquadError | null): void {
  if (error) {
    const [code, message] = ERRORS[error];
    throw new HttpsError(code, message, {reason: error});
  }
}

/**
 * Reads the groupId from callable data.
 * @param {unknown} data Callable data.
 * @return {string} The group id.
 */
function groupIdOf(data: unknown): string {
  const groupId = (data as {groupId?: unknown} | null)?.groupId;
  if (
    typeof groupId !== "string" ||
    groupId.length === 0 ||
    groupId.length > 128 ||
    groupId.includes("/")
  ) {
    throw new HttpsError("invalid-argument", "groupId is required");
  }
  return groupId;
}

/** Lists or updates a public squad. Input: { groupId, description, tags,
 * focusArea }. */
export const publishSquadListing = onCall(async (request) => {
  const uid = requireUid(request.auth);
  const groupId = groupIdOf(request.data);
  const profile = parseSquadProfile(request.data);
  if (typeof profile === "string") {
    throw new HttpsError("invalid-argument", `Invalid ${profile}`,
      {reason: profile});
  }
  check(await publishSquad(getFirestore(), uid, groupId, profile));
  return {groupId};
});

/** Removes a squad from the public directory. Input: { groupId }. */
export const unpublishSquadListing = onCall(async (request) => {
  const uid = requireUid(request.auth);
  const groupId = groupIdOf(request.data);
  check(await unpublishSquad(getFirestore(), uid, groupId));
  return {groupId};
});

/** Approves a join request. Input: { groupId, uid } (uid = requester). */
export const approveSquadJoinRequest = onCall(async (request) => {
  const caller = requireUid(request.auth);
  const groupId = groupIdOf(request.data);
  const requester = (request.data as {uid?: unknown} | null)?.uid;
  if (typeof requester !== "string" || !UID_PATTERN.test(requester)) {
    throw new HttpsError("invalid-argument", "uid is required");
  }
  check(await approveJoinRequest(getFirestore(), caller, groupId, requester));
  return {groupId, uid: requester};
});

/** Starts a sprint ({ groupId, lengthDays: 30 | 60 | 90 }) or ends it
 * ({ groupId, lengthDays: null }). */
export const setSquadSprint = onCall(async (request) => {
  const uid = requireUid(request.auth);
  const groupId = groupIdOf(request.data);
  const lengthDays = (request.data as {lengthDays?: unknown} | null)
    ?.lengthDays;
  const sprint = lengthDays === null ?
    null :
    parseSprint(lengthDays, Math.floor(Date.now() / 86_400_000));
  if (lengthDays !== null && !sprint) {
    throw new HttpsError("invalid-argument", "lengthDays must be 30, 60 or 90");
  }
  check(await setSprint(getFirestore(), uid, groupId, sprint));
  return {groupId, sprint};
});
