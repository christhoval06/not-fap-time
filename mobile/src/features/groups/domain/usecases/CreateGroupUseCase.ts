import { AppError, err, ok, Result } from '@core/errors/AppError';
import { Group } from '../entities/Group';
import { GroupKeyVault } from '../repository/GroupKeyRepositories';
import { GroupRepository } from '../repository/GroupRepository';
import { SyncGroupKeysUseCase } from './SyncGroupKeysUseCase';

export class CreateGroupUseCase {
  constructor(
    private readonly repository: GroupRepository,
    private readonly vault: GroupKeyVault,
    private readonly syncKeys: SyncGroupKeysUseCase,
  ) {}

  async execute(name: string): Promise<Result<Group>> {
    const trimmed = name.trim();
    if (!trimmed) {
      return err(new AppError('VALIDATION_ERROR', 'Group name is required'));
    }

    const identity = await this.vault.getIdentity();
    if (!identity.ok) return identity;

    // The group is born claimed by this device, so no other device can bootstrap it.
    const created = await this.repository.createGroup(trimmed, identity.data.keyId);
    if (!created.ok) return created;
    const group = created.data;

    const key = await this.vault.createGroupKey(group.id, group.keyVersion);
    if (!key.ok) return key;

    // Publishes this device and wraps the new key for the creator's other devices.
    await this.syncKeys.execute(group.id);
    return ok(group);
  }
}
