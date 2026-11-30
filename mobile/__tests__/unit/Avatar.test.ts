import { err, ok, AppError, Result } from '@core/errors/AppError';
import {
  avatarFromJson,
  avatarToModel,
} from '@features/profile/data/models/AvatarModel';
import { FirebaseAvatarRepository } from '@features/profile/data/repository/FirebaseAvatarRepository';
import {
  Avatar,
  DEFAULT_AVATAR,
  MAX_PHOTO_URI_LENGTH,
  PresetAvatar,
  visibleAvatar,
} from '@features/profile/domain/entities/Avatar';
import { AvatarRepository } from '@features/profile/domain/repository/AvatarRepository';
import { PhotoPicker } from '@features/profile/domain/repository/PhotoPicker';
import { PickAvatarPhotoUseCase } from '@features/profile/domain/usecases/PickAvatarPhotoUseCase';
import { SaveAvatarUseCase } from '@features/profile/domain/usecases/SaveAvatarUseCase';

const PHOTO = 'data:image/jpeg;base64,AAAA';

class InMemoryAvatarRepository implements AvatarRepository {
  public saved: Avatar = DEFAULT_AVATAR;
  async getAvatar(): Promise<Result<Avatar>> {
    return ok(this.saved);
  }
  async saveAvatar(avatar: Avatar): Promise<Result<Avatar>> {
    this.saved = avatar;
    return ok(avatar);
  }
}

class FakePicker implements PhotoPicker {
  constructor(private readonly result: Result<string | null>) {}
  async pickPhoto(): Promise<Result<string | null>> {
    return this.result;
  }
}

describe('FirebaseAvatarRepository', () => {
  const auth = { ensureSignedIn: async () => ok('alice123') };
  const preset: PresetAvatar = {
    kind: 'preset',
    iconId: 'moon',
    toneId: 'primary',
  };

  it('loads a saved preset on another device', async () => {
    let saved: PresetAvatar | null = null;
    const remote = {
      getPreset: async () => saved,
      savePreset: async (_uid: string, avatar: PresetAvatar) => {
        saved = avatar;
      },
    };
    const first = new FirebaseAvatarRepository(
      auth,
      remote,
      new InMemoryAvatarRepository(),
      false,
    );
    const second = new FirebaseAvatarRepository(
      auth,
      remote,
      new InMemoryAvatarRepository(),
      false,
    );

    expect(await first.saveAvatar(preset)).toEqual(ok(preset));
    expect(await second.getAvatar()).toEqual(ok(preset));
  });

  it('reports a failed preset save and keeps the previous local avatar', async () => {
    const local = new InMemoryAvatarRepository();
    const remote = {
      getPreset: async () => null,
      savePreset: async () => {
        throw new Error('offline');
      },
    };
    const repository = new FirebaseAvatarRepository(auth, remote, local, false);

    expect(await repository.saveAvatar(preset)).toMatchObject({
      ok: false,
      error: { code: 'NETWORK_ERROR' },
    });
    expect(await repository.getAvatar()).toEqual(ok(DEFAULT_AVATAR));
  });

  it('keeps a photo on the device', async () => {
    const local = new InMemoryAvatarRepository();
    const remote = {
      getPreset: async () => preset,
      savePreset: async () => {
        throw new Error('Photo upload attempted');
      },
    };
    const repository = new FirebaseAvatarRepository(auth, remote, local, true);
    const photo: Avatar = { kind: 'photo', uri: PHOTO };

    expect(await repository.saveAvatar(photo)).toEqual(ok(photo));
    expect(await repository.getAvatar()).toEqual(ok(photo));
  });
});

describe('SaveAvatarUseCase', () => {
  it('saves a valid preset', async () => {
    const repo = new InMemoryAvatarRepository();
    const avatar: Avatar = {
      kind: 'preset',
      iconId: 'moon',
      toneId: 'primary',
    };
    const result = await new SaveAvatarUseCase(repo).execute(avatar);
    expect(result.ok).toBe(true);
    expect(repo.saved).toEqual(avatar);
  });

  it('saves a small on-device photo', async () => {
    const repo = new InMemoryAvatarRepository();
    const result = await new SaveAvatarUseCase(repo).execute({
      kind: 'photo',
      uri: PHOTO,
    });
    expect(result.ok).toBe(true);
  });

  it.each<Avatar>([
    { kind: 'photo', uri: 'https://example.com/me.jpg' },
    {
      kind: 'photo',
      uri: `data:image/jpeg;base64,${'A'.repeat(MAX_PHOTO_URI_LENGTH)}`,
    },
    { kind: 'preset', iconId: 'nope' as never, toneId: 'streak' },
  ])('rejects invalid avatar %#', async avatar => {
    const repo = new InMemoryAvatarRepository();
    const result = await new SaveAvatarUseCase(repo).execute(avatar);
    expect(result.ok).toBe(false);
    expect(repo.saved).toBe(DEFAULT_AVATAR);
  });
});

describe('PickAvatarPhotoUseCase', () => {
  it('returns a photo avatar', async () => {
    const result = await new PickAvatarPhotoUseCase(
      new FakePicker(ok(PHOTO)),
    ).execute();
    expect(result).toEqual({ ok: true, data: { kind: 'photo', uri: PHOTO } });
  });

  it('returns null when the user cancels', async () => {
    const result = await new PickAvatarPhotoUseCase(
      new FakePicker(ok(null)),
    ).execute();
    expect(result).toEqual({ ok: true, data: null });
  });

  it('passes picker errors through', async () => {
    const failure = err(new AppError('UNKNOWN_ERROR', 'denied'));
    const result = await new PickAvatarPhotoUseCase(
      new FakePicker(failure),
    ).execute();
    expect(result.ok).toBe(false);
  });
});

describe('AvatarModel', () => {
  it('round-trips presets and photos', () => {
    const preset: Avatar = {
      kind: 'preset',
      iconId: 'bird',
      toneId: 'neutral',
    };
    const photo: Avatar = { kind: 'photo', uri: PHOTO };
    expect(avatarFromJson(JSON.stringify(avatarToModel(preset)))).toEqual(
      preset,
    );
    expect(avatarFromJson(JSON.stringify(avatarToModel(photo)))).toEqual(photo);
  });

  it('falls back to the default for missing or corrupt data', () => {
    expect(avatarFromJson(null)).toBe(DEFAULT_AVATAR);
    expect(avatarFromJson('{not json')).toBe(DEFAULT_AVATAR);
    expect(
      avatarFromJson(
        JSON.stringify({ kind: 'preset', iconId: 'x', toneId: 'y' }),
      ),
    ).toBe(DEFAULT_AVATAR);
  });
});

describe('visibleAvatar', () => {
  const photo: Avatar = { kind: 'photo', uri: PHOTO };
  const preset: Avatar = { kind: 'preset', iconId: 'moon', toneId: 'primary' };

  it('hides a saved photo when photos are disabled', () => {
    expect(visibleAvatar(photo, false)).toBe(DEFAULT_AVATAR);
  });

  it('keeps photos when enabled and presets always', () => {
    expect(visibleAvatar(photo, true)).toBe(photo);
    expect(visibleAvatar(preset, false)).toBe(preset);
  });
});
