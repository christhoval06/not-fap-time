export interface GroupInvite {
  code: string;
  groupId: string;
  expiresAt: Date;
}

export interface JoinedGroup {
  groupId: string;
  groupName: string;
}

/** Crockford-style alphabet without ambiguous characters (no 0/O/1/I/L). */
export const INVITE_CODE_PATTERN = /^[2-9A-HJKMNP-Z]{8}$/;

export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '');
}

/** Display as XXXX-XXXX. */
export function formatInviteCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}
