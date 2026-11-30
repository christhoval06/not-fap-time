import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import type {
  SquadProfile,
  SquadSprintLength,
} from '../../domain/entities/Squad';
import { SquadActionsDataSource } from './SquadDataSource';

async function call<Input, Output = unknown>(
  name: string,
  input: Input,
): Promise<Output> {
  const invoke = httpsCallable<Input, Output>(getFunctions(), name);
  return (await invoke(input)).data;
}

export class FirebaseSquadActionsDataSource implements SquadActionsDataSource {
  async approve(groupId: string, uid: string) {
    await call('approveSquadJoinRequest', { groupId, uid });
  }

  async publish(groupId: string, profile: SquadProfile) {
    await call('publishSquadListing', { groupId, ...profile });
  }

  async unpublish(groupId: string) {
    await call('unpublishSquadListing', { groupId });
  }

  async setSprint(groupId: string, lengthDays: SquadSprintLength | null) {
    const result = await call<
      { groupId: string; lengthDays: SquadSprintLength | null },
      { sprint: unknown }
    >('setSquadSprint', { groupId, lengthDays });
    return result.sprint;
  }
}
