import { SquadSprint } from './Squad';

export interface Group {
  id: string;
  name: string;
  createdBy?: string | null;
  sprint?: SquadSprint | null;
  memberIds: string[];
  /** Current group key version; messages are encrypted with this key. */
  keyVersion: number;
  /**
   * Device keyId that won the right to generate the initial group key.
   * Null for groups created before key sharing (they bootstrap on first sync).
   */
  keyBootstrapKeyId: string | null;
  createdAt: Date;
}
