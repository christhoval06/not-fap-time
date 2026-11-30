import {FieldValue, getFirestore} from "firebase-admin/firestore";
import {HttpsError, onCall} from "firebase-functions/v2/https";
import {
  checkInvite,
  generateInviteCode,
  INVITE_CODE_PATTERN,
  INVITE_MAX_USES,
  INVITE_TTL_MS,
  InviteRecord,
  MAX_GROUP_MEMBERS,
} from "../services/invites";

const MEMBER_PROVIDERS = ["google.com", "apple.com"];

interface CallerAuth {
  uid: string;
  token: {firebase?: {identities?: Record<string, unknown>}};
}

/**
 * Returns the caller uid, or throws unless they signed in with Apple or
 * Google. Anonymous (guest) tokens have no provider identity.
 * @param {CallerAuth | undefined} auth Callable auth context.
 * @return {string} The caller uid.
 */
function requireUid(auth: CallerAuth | undefined): string {
  if (!auth?.uid) {
    throw new HttpsError("unauthenticated", "Sign in required");
  }
  const identities = auth.token.firebase?.identities ?? {};
  if (!MEMBER_PROVIDERS.some((provider) => provider in identities)) {
    throw new HttpsError(
      "permission-denied",
      "Sign in with Apple or Google required",
    );
  }
  return auth.uid;
}

export const createGroupInvite = onCall(async (request) => {
  const uid = requireUid(request.auth);
  const groupId = (request.data as { groupId?: unknown } | null)?.groupId;
  if (
    typeof groupId !== "string" ||
    groupId.length === 0 ||
    groupId.length > 128
  ) {
    throw new HttpsError("invalid-argument", "groupId is required");
  }

  const db = getFirestore();
  const groupSnap = await db.collection("groups").doc(groupId).get();
  const memberIds = groupSnap.get("memberIds");
  const isMember = Array.isArray(memberIds) && memberIds.includes(uid);
  if (!groupSnap.exists || !isMember) {
    // Same error for missing and not-a-member to avoid leaking group existence.
    throw new HttpsError("permission-denied", "Not a member of this group");
  }

  const nowMs = Date.now();
  const record: InviteRecord = {
    groupId,
    createdBy: uid,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + INVITE_TTL_MS,
    maxUses: INVITE_MAX_USES,
    uses: 0,
  };

  // create() fails on collision; retry with a fresh code.
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = generateInviteCode();
    try {
      await db.collection("groupInvites").doc(code).create(record);
      return {code, groupId, expiresAtMs: record.expiresAtMs};
    } catch (error) {
      const ALREADY_EXISTS = 6;
      if ((error as { code?: number }).code !== ALREADY_EXISTS) throw error;
    }
  }
  throw new HttpsError("internal", "Could not allocate invite code");
});

export const acceptGroupInvite = onCall(async (request) => {
  const uid = requireUid(request.auth);
  const code = (request.data as { code?: unknown } | null)?.code;
  if (typeof code !== "string" || !INVITE_CODE_PATTERN.test(code)) {
    throw new HttpsError("invalid-argument", "Invalid invite code");
  }

  const db = getFirestore();
  const inviteRef = db.collection("groupInvites").doc(code);

  return db.runTransaction(async (tx) => {
    const inviteSnap = await tx.get(inviteRef);
    const invite = inviteSnap.data() as Partial<InviteRecord> | undefined;
    const rejection = checkInvite(invite, Date.now());
    if (rejection === "not-found") {
      throw new HttpsError("not-found", "Invite not found");
    }
    if (rejection) {
      throw new HttpsError("failed-precondition", "Invite is no longer valid");
    }

    const groupId = invite!.groupId!;
    const groupRef = db.collection("groups").doc(groupId);
    const groupSnap = await tx.get(groupRef);
    if (!groupSnap.exists) {
      throw new HttpsError("not-found", "Invite not found");
    }

    const memberIds: string[] = Array.isArray(groupSnap.get("memberIds")) ?
      groupSnap.get("memberIds") :
      [];
    const groupName = typeof groupSnap.get("name") === "string" ?
      groupSnap.get("name") :
      "";

    if (memberIds.includes(uid)) {
      return {groupId, groupName};
    }
    if (memberIds.length >= MAX_GROUP_MEMBERS) {
      throw new HttpsError("resource-exhausted", "Group is full");
    }

    tx.update(groupRef, {memberIds: FieldValue.arrayUnion(uid)});
    tx.update(inviteRef, {uses: FieldValue.increment(1)});
    return {groupId, groupName};
  });
});
