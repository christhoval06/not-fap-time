import { err, ok, AppError, Result } from '@core/errors/AppError';
import {
  avatarFromJson,
  avatarToModel,
} from '@features/profile/data/models/AvatarModel';
import { AvatarDataSource } from '@features/profile/data/datasources/AvatarDataSource';
import { PublicAvatarModel } from '@features/profile/data/models/PublicAvatarModel';
import { FirebaseAvatarRepository } from '@features/profile/data/repository/FirebaseAvatarRepository';
import {
  Avatar,
  DEFAULT_AVATAR,
  MAX_PHOTO_URI_LENGTH,
  PhotoAvatar,
  PresetAvatar,
  visibleAvatar,
} from '@features/profile/domain/entities/Avatar';
import { AvatarRepository } from '@features/profile/domain/repository/AvatarRepository';
import {
  PhotoPicker,
  PhotoSource,
} from '@features/profile/domain/repository/PhotoPicker';
import { PickAvatarPhotoUseCase } from '@features/profile/domain/usecases/PickAvatarPhotoUseCase';
import { SaveAvatarUseCase } from '@features/profile/domain/usecases/SaveAvatarUseCase';

const PHOTO = 'file:///tmp/react-native-image-crop-picker/square.jpg';
const REMOTE_PHOTO =
  'https://firebasestorage.googleapis.com/v0/b/demo.appspot.com/o/avatars%2Falice123%2Fabc12345.jpg?alt=media&token=1234-abcd';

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
  public sources: PhotoSource[] = [];
  constructor(private readonly result: Result<string | null>) {}
  async pickPhoto(source: PhotoSource): Promise<Result<string | null>> {
    this.sources.push(source);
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

  /** In-memory stand-in for Firestore + Storage, honouring the same contract. */
  class FakeRemote implements AvatarDataSource {
    public saved: Avatar | null = null;
    public uploads: string[] = [];
    public failWith: Error | null = null;
    async getAvatar(): Promise<Avatar | null> {
      return this.saved;
    }
    async savePreset(_uid: string, avatar: PresetAvatar): Promise<void> {
      if (this.failWith) {
        throw this.failWith;
      }
      this.saved = avatar;
    }
    async savePhoto(_uid: string, localUri: string): Promise<PhotoAvatar> {
      if (this.failWith) {
        throw this.failWith;
      }
      this.uploads.push(localUri);
      const photo: PhotoAvatar = { kind: 'photo', uri: REMOTE_PHOTO };
      this.saved = photo;
      return photo;
    }
  }

  it('loads a saved preset on another device', async () => {
    const remote = new FakeRemote();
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
    const remote = new FakeRemote();
    remote.failWith = new Error('offline');
    const repository = new FirebaseAvatarRepository(auth, remote, local, false);

    expect(await repository.saveAvatar(preset)).toMatchObject({
      ok: false,
      error: { code: 'NETWORK_ERROR' },
    });
    expect(local.saved).toBe(DEFAULT_AVATAR);
  });

  it('uploads a picked photo and saves the public URL', async () => {
    const local = new InMemoryAvatarRepository();
    const remote = new FakeRemote();
    const repository = new FirebaseAvatarRepository(auth, remote, local, true);

    const result = await repository.saveAvatar({ kind: 'photo', uri: PHOTO });

    expect(remote.uploads).toEqual([PHOTO]);
    expect(result).toEqual(ok({ kind: 'photo', uri: REMOTE_PHOTO }));
    expect(local.saved).toEqual({ kind: 'photo', uri: REMOTE_PHOTO });
    const otherDevice = new FirebaseAvatarRepository(
      auth,
      remote,
      new InMemoryAvatarRepository(),
      true,
    );
    expect(await otherDevice.getAvatar()).toEqual(
      ok({ kind: 'photo', uri: REMOTE_PHOTO }),
    );
  });

  it('does not upload an already-saved photo again', async () => {
    const remote = new FakeRemote();
    const repository = new FirebaseAvatarRepository(
      auth,
      remote,
      new InMemoryAvatarRepository(),
      true,
    );
    const saved: Avatar = { kind: 'photo', uri: REMOTE_PHOTO };

    expect(await repository.saveAvatar(saved)).toEqual(ok(saved));
    expect(remote.uploads).toEqual([]);
  });

  it('refuses photos when the feature is off', async () => {
    const remote = new FakeRemote();
    const repository = new FirebaseAvatarRepository(
      auth,
      remote,
      new InMemoryAvatarRepository(),
      false,
    );

    const result = await repository.saveAvatar({ kind: 'photo', uri: PHOTO });

    expect(result.ok).toBe(false);
    expect(remote.uploads).toEqual([]);
  });

  it('reports a failed upload', async () => {
    const local = new InMemoryAvatarRepository();
    const remote = new FakeRemote();
    remote.failWith = new Error('offline');
    const repository = new FirebaseAvatarRepository(auth, remote, local, true);

    expect(
      await repository.saveAvatar({ kind: 'photo', uri: PHOTO }),
    ).toMatchObject({ ok: false, error: { code: 'NETWORK_ERROR' } });
    expect(local.saved).toBe(DEFAULT_AVATAR);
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

  it('saves a picked square photo', async () => {
    const repo = new InMemoryAvatarRepository();
    const result = await new SaveAvatarUseCase(repo).execute({
      kind: 'photo',
      uri: PHOTO,
    });
    expect(result.ok).toBe(true);
  });

  it.each<Avatar>([
    { kind: 'photo', uri: 'data:image/jpeg;base64,AAAA' },
    { kind: 'photo', uri: 'javascript:alert(1)' },
    { kind: 'photo', uri: `https://x.dev/${'a'.repeat(MAX_PHOTO_URI_LENGTH)}` },
    { kind: 'preset', iconId: 'nope' as never, toneId: 'streak' },
  ])('rejects invalid avatar %#', async avatar => {
    const repo = new InMemoryAvatarRepository();
    const result = await new SaveAvatarUseCase(repo).execute(avatar);
    expect(result.ok).toBe(false);
    expect(repo.saved).toBe(DEFAULT_AVATAR);
  });
});

describe('PickAvatarPhotoUseCase', () => {
  it.each<PhotoSource>(['library', 'camera'])(
    'returns a photo avatar from the %s',
    async source => {
      const picker = new FakePicker(ok(PHOTO));
      const result = await new PickAvatarPhotoUseCase(picker).execute(source);
      expect(picker.sources).toEqual([source]);
      expect(result).toEqual({
        ok: true,
        data: { kind: 'photo', uri: PHOTO },
      });
    },
  );

  it('rejects a picker result that is not a local file', async () => {
    const result = await new PickAvatarPhotoUseCase(
      new FakePicker(ok(REMOTE_PHOTO)),
    ).execute('library');
    expect(result.ok).toBe(false);
  });

  it('returns null when the user cancels', async () => {
    const result = await new PickAvatarPhotoUseCase(
      new FakePicker(ok(null)),
    ).execute('camera');
    expect(result).toEqual({ ok: true, data: null });
  });

  it('passes picker errors through', async () => {
    const failure = err(new AppError('UNKNOWN_ERROR', 'denied'));
    const result = await new PickAvatarPhotoUseCase(
      new FakePicker(failure),
    ).execute('library');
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

describe('PublicAvatarModel', () => {
  it('round-trips presets and uploaded photos', () => {
    expect(
      PublicAvatarModel.fromRaw({ iconId: 'moon', toneId: 'primary' }),
    ).toEqual({
      kind: 'preset',
      iconId: 'moon',
      toneId: 'primary',
    });
    expect(PublicAvatarModel.fromRaw({ photoUrl: REMOTE_PHOTO })).toEqual({
      kind: 'photo',
      uri: REMOTE_PHOTO,
    });
    expect(
      PublicAvatarModel.toDto({ kind: 'photo', uri: REMOTE_PHOTO }),
    ).toEqual({ photoUrl: REMOTE_PHOTO });
  });

  it('never publishes a local photo', () => {
    expect(PublicAvatarModel.toDto({ kind: 'photo', uri: PHOTO })).toBeNull();
  });

  it.each([
    undefined,
    null,
    { photoUrl: PHOTO },
    { photoUrl: 42 },
    { uri: 'x' },
  ])('ignores invalid stored avatar %#', raw => {
    expect(PublicAvatarModel.fromRaw(raw)).toBeNull();
  });
});
