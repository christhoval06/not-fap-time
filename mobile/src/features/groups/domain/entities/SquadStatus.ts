import { SquadSprint } from './Squad';

export type SquadJoinState = 'notJoined' | 'requested' | 'member';

export function squadJoinState(
  groupId: string,
  memberIds: ReadonlySet<string>,
  pendingIds: ReadonlySet<string>,
): SquadJoinState {
  if (memberIds.has(groupId)) return 'member';
  return pendingIds.has(groupId) ? 'requested' : 'notJoined';
}

export function getSprintProgress(sprint: SquadSprint, now: number) {
  const elapsed = Math.floor(now / 86_400_000) - sprint.startDay + 1;
  const day = Math.max(1, Math.min(elapsed, sprint.lengthDays));
  return {
    day,
    complete: elapsed > sprint.lengthDays,
    fraction: day / sprint.lengthDays,
  };
}
