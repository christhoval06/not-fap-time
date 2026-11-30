import { LeaderboardEntryModel } from '@features/leaderboard/data/models/LeaderboardEntryModel';
import { DEFAULT_AVATAR } from '@features/profile/domain/entities/Avatar';

describe('LeaderboardEntryModel avatar', () => {
  it('renders the saved preset from a leaderboard document', () => {
    const entry = LeaderboardEntryModel.fromRaw(
      'alice123',
      { avatar: { iconId: 'moon', toneId: 'primary' } },
      1,
      'bob123',
    );

    expect(entry.avatar).toEqual({
      kind: 'preset',
      iconId: 'moon',
      toneId: 'primary',
    });
  });

  it.each([
    undefined,
    { iconId: 'unknown', toneId: 'primary' },
    { uri: 'photo' },
  ])(
    'uses the default preset when the stored avatar is missing or invalid',
    avatar => {
      const entry = LeaderboardEntryModel.fromRaw(
        'alice123',
        { avatar },
        1,
        'bob123',
      );
      expect(entry.avatar).toEqual(DEFAULT_AVATAR);
    },
  );
});
