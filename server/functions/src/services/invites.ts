import {randomInt} from "node:crypto";

/** No 0/O/1/I/L (transcription mistakes). Must match the mobile pattern. */
export const INVITE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const INVITE_CODE_LENGTH = 8;
export const INVITE_CODE_PATTERN = /^[2-9A-HJKMNP-Z]{8}$/;
export const INVITE_TTL_MS = 72 * 60 * 60 * 1000;
export const INVITE_MAX_USES = 10;
export const MAX_GROUP_MEMBERS = 50;

export interface InviteRecord {
  groupId: string;
  createdBy: string;
  createdAtMs: number;
  expiresAtMs: number;
  maxUses: number;
  uses: number;
}

/**
 * ~39 bits of CSPRNG entropy; guessing is bounded by expiry and rate limits.
 * @return {string} An 8-character invite code.
 */
export function generateInviteCode(): string {
  let code = "";
  for (let i = 0; i < INVITE_CODE_LENGTH; i++) {
    code += INVITE_ALPHABET[randomInt(INVITE_ALPHABET.length)];
  }
  return code;
}

export type InviteRejection = "not-found" | "expired" | "exhausted";

/**
 * Validates an invite record.
 * @param {Partial<InviteRecord> | undefined} invite Stored invite, if any.
 * @param {number} nowMs Current time in ms.
 * @return {InviteRejection | null} Rejection reason, or null if usable.
 */
export function checkInvite(
  invite: Partial<InviteRecord> | undefined,
  nowMs: number,
): InviteRejection | null {
  if (!invite || typeof invite.groupId !== "string") return "not-found";
  if (typeof invite.expiresAtMs !== "number" || invite.expiresAtMs <= nowMs) {
    return "expired";
  }
  const uses = typeof invite.uses === "number" ? invite.uses : 0;
  const maxUses = typeof invite.maxUses === "number" ? invite.maxUses : 0;
  if (uses >= maxUses) return "exhausted";
  return null;
}
