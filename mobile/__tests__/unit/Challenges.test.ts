import { AppError, err, ok } from '@core/errors/AppError';
import {
  Challenge,
  resolveLocalizedText,
} from '@features/challenges/domain/entities/Challenge';
import { DailyHabitRepository } from '@features/challenges/domain/repository/DailyHabitRepository';
import { GetTodayHabitPointsUseCase } from '@features/challenges/domain/usecases/GetTodayHabitPointsUseCase';
import { LogDailyHabitUseCase } from '@features/challenges/domain/usecases/LogDailyHabitUseCase';
import { translateDailyHabitError } from '@features/challenges/data/repository/translateDailyHabitError';
import { getChallengeSections } from '@features/challenges/presentation/hooks/getChallengeSections';
import { ChallengeProgress } from '@features/challenges/domain/entities/ChallengeProgress';
import { ChallengeParticipationRepository } from '@features/challenges/domain/repository/ChallengeParticipationRepository';
import { GetChallengesUseCase } from '@features/challenges/domain/usecases/GetChallengesUseCase';
import { JoinChallengeUseCase } from '@features/challenges/domain/usecases/JoinChallengeUseCase';
import { LeaveChallengeUseCase } from '@features/challenges/domain/usecases/LeaveChallengeUseCase';
import { GetMyPointsUseCase } from '@features/challenges/domain/usecases/GetMyPointsUseCase';
import { ChallengeModel } from '@features/challenges/data/models/ChallengeModel';
import { ChallengeProgressModel } from '@features/challenges/data/models/ChallengeProgressModel';
import { PointsSummaryModel } from '@features/challenges/data/models/PointsSummaryModel';

const base = {
  title: { en: 'Show up', es: 'Hazte presente' },
  description: { en: 'Check in daily' },
  type: 'checkins' as const,
  active: true,
  target: 3,
  points: 10,
  startDay: 5,
  endDay: 10,
};

const challenge = (id: string, endDay = base.endDay): Challenge => ({
  ...base,
  id,
  endDay,
  pointsPerDay: 0,
  category: null,
});

class InMemoryParticipation implements ChallengeParticipationRepository {
  constructor(private progress: ChallengeProgress[] = []) {}

  async getMyProgress() {
    return ok(this.progress);
  }

  async join(id: string) {
    if (this.progress.some(item => item.challengeId === id)) {
      return err(new AppError('CONFLICT', 'Already joined'));
    }
    this.progress.push({
      challengeId: id,
      progress: 0,
      status: 'active',
      completedAt: null,
      lastCountedDay: null,
    });
    return ok(undefined);
  }

  async leave(id: string) {
    if (
      this.progress.some(
        item => item.challengeId === id && item.status === 'completed',
      )
    ) {
      return err(new AppError('UNAUTHORIZED', 'Challenge already completed'));
    }
    this.progress = this.progress.filter(item => item.challengeId !== id);
    return ok(undefined);
  }
}

describe('GetChallengesUseCase', () => {
  it('merges progress and groups visible cards by participation, then end day', async () => {
    const catalog = {
      getActiveChallenges: async () =>
        ok([
          challenge('later', 14),
          challenge('finished', 8),
          challenge('ended', 9),
          challenge('endedJoined', 9),
          challenge('joined', 13),
          challenge('today'),
        ]),
    };
    const progress = new InMemoryParticipation([
      {
        challengeId: 'joined',
        progress: 2,
        status: 'active',
        completedAt: null,
        lastCountedDay: null,
      },
      {
        challengeId: 'endedJoined',
        progress: 1,
        status: 'active',
        completedAt: null,
        lastCountedDay: null,
      },
      {
        challengeId: 'finished',
        progress: 3,
        status: 'completed',
        completedAt: new Date(0),
        lastCountedDay: null,
      },
      {
        challengeId: 'missing',
        progress: 1,
        status: 'active',
        completedAt: null,
        lastCountedDay: null,
      },
    ]);

    const result = await new GetChallengesUseCase(
      catalog,
      progress,
      () => 10,
    ).execute();

    expect(result).toEqual(
      ok([
        {
          ...challenge('joined', 13),
          participation: 'active',
          progress: 2,
          doneToday: false,
          isEnded: false,
          daysLeft: 4,
        },
        {
          ...challenge('today'),
          participation: 'notJoined',
          progress: 0,
          doneToday: false,
          isEnded: false,
          daysLeft: 1,
        },
        {
          ...challenge('later', 14),
          participation: 'notJoined',
          progress: 0,
          doneToday: false,
          isEnded: false,
          daysLeft: 5,
        },
        {
          ...challenge('finished', 8),
          participation: 'completed',
          progress: 3,
          doneToday: false,
          isEnded: true,
          daysLeft: 0,
        },
      ]),
    );
  });
});

describe('JoinChallengeUseCase', () => {
  it.each([3, 11])(
    'rejects a join outside the UTC window on day %s',
    async day => {
      const repository = new InMemoryParticipation();
      const useCase = new JoinChallengeUseCase(repository, () => day);
      expect(await useCase.execute(challenge('test'))).toMatchObject({
        ok: false,
        error: { code: 'VALIDATION_ERROR' },
      });
      expect(await repository.getMyProgress()).toEqual(ok([]));
    },
  );

  it.each([4, 5, 10])('joins on eligible UTC day %s', async day => {
    const repository = new InMemoryParticipation();
    const useCase = new JoinChallengeUseCase(repository, () => day);
    expect(await useCase.execute(challenge('test'))).toEqual(ok(undefined));
    expect(await repository.getMyProgress()).toEqual(
      ok([
        {
          challengeId: 'test',
          progress: 0,
          status: 'active',
          completedAt: null,
          lastCountedDay: null,
        },
      ]),
    );
    expect(await new LeaveChallengeUseCase(repository).execute('test')).toEqual(
      ok(undefined),
    );
    expect(await repository.getMyProgress()).toEqual(ok([]));
  });
});

describe('resolveLocalizedText', () => {
  it('tries the exact locale, base language, English and then any translation', () => {
    const translations = { ...base.title, 'es-mx': 'Registra tu día' };
    expect(resolveLocalizedText(translations, 'es-MX')).toBe('Registra tu día');
    expect(resolveLocalizedText(translations, 'es-ES')).toBe(base.title.es);
    expect(resolveLocalizedText(translations, 'fr')).toBe(base.title.en);
    expect(resolveLocalizedText({ de: 'Hallo' }, 'fr')).toBe('Hallo');
  });
});

describe('ChallengeModel', () => {
  it('keeps supported fields and valid translations', () => {
    expect(
      ChallengeModel.fromRaw('test', {
        ...base,
        active: true,
        type: 'cleanRun',
        title: {
          ...base.title,
          'es-MX': 'Registra tu día',
          it: false,
          de: ' ',
        },
      }),
    ).toEqual({
      ...challenge('test'),
      type: 'cleanRun',
      title: { ...base.title, 'es-mx': 'Registra tu día' },
    });
  });

  it.each([
    { title: ['Show up'] },
    { description: { en: false } },
    { type: 'unknown' },
    { target: 0 },
    { target: 1.5 },
    { points: -1 },
    { startDay: NaN },
    { endDay: 4 },
  ])('rejects malformed fields %j', fields => {
    expect(ChallengeModel.fromRaw('test', { ...base, ...fields })).toBeNull();
  });
});

describe('ChallengeProgressModel', () => {
  it('defaults a newly joined document to active and zero progress', () => {
    expect(ChallengeProgressModel.fromRaw('test', { joinedAt: {} })).toEqual({
      challengeId: 'test',
      progress: 0,
      status: 'active',
      completedAt: null,
      lastCountedDay: null,
    });
  });

  it('converts completion timestamps to dates and preserves server progress', () => {
    const date = new Date(10);
    expect(
      ChallengeProgressModel.fromRaw('test', {
        progress: 3,
        status: 'completed',
        completedAt: { toDate: () => date },
      }),
    ).toEqual({
      challengeId: 'test',
      progress: 3,
      status: 'completed',
      completedAt: date,
      lastCountedDay: null,
    });
  });

  it('defaults malformed fields', () => {
    expect(
      ChallengeProgressModel.fromRaw('test', {
        progress: -1,
        status: 'unknown',
        completedAt: { toDate: () => new Date(NaN) },
      }),
    ).toEqual({
      challengeId: 'test',
      progress: 0,
      status: 'active',
      completedAt: null,
      lastCountedDay: null,
    });
  });
});

it('reads the points total and defaults a missing summary to zero', async () => {
  expect(PointsSummaryModel.fromRaw(undefined)).toBe(0);
  expect(PointsSummaryModel.fromRaw({ total: '10' })).toBe(0);
  const useCase = new GetMyPointsUseCase({
    getMyPoints: async () => ok(PointsSummaryModel.fromRaw({ total: 10 })),
  });
  expect(await useCase.execute()).toEqual(ok(10));
});

const dailyRaw = { ...base, type: 'daily', points: 0, pointsPerDay: 8 };
const dailyHabit: Challenge = {
  ...base,
  id: 'read',
  type: 'daily',
  points: 0,
  pointsPerDay: 8,
  category: 'reading',
};

describe('daily challenge models', () => {
  it('keeps the daily award and recognized category with a zero bonus', () => {
    expect(
      ChallengeModel.fromRaw('read', { ...dailyRaw, category: 'reading' }),
    ).toEqual(dailyHabit);
  });

  it.each([undefined, 'unknown'])(
    'falls back to other for category %s',
    category => {
      expect(
        ChallengeModel.fromRaw('read', { ...dailyRaw, category }),
      ).toMatchObject({ category: 'other' });
    },
  );

  it.each([
    { target: 0 },
    { target: 366 },
    { points: -1 },
    { points: 1001 },
    { pointsPerDay: undefined },
    { pointsPerDay: 0 },
    { pointsPerDay: 21 },
    { pointsPerDay: 1.5 },
  ])(
    'drops daily challenge documents outside the server limits: %j',
    overrides => {
      expect(
        ChallengeModel.fromRaw('read', { ...dailyRaw, ...overrides }),
      ).toBeNull();
    },
  );

  it.each([
    [1, 0, 1],
    [365, 1000, 20],
  ])(
    'accepts boundary values (%s days, %s bonus points, %s points per day)',
    (target, points, pointsPerDay) => {
      expect(
        ChallengeModel.fromRaw('read', {
          ...dailyRaw,
          target,
          points,
          pointsPerDay,
        }),
      ).toMatchObject({ target, points, pointsPerDay });
    },
  );
});

it('marks only daily habits counted on the current local day as done today', async () => {
  const catalog = [
    dailyHabit,
    { ...dailyHabit, id: 'yesterday' },
    challenge('streak'),
  ];
  const progress = catalog.map(({ id }) =>
    ChallengeProgressModel.fromRaw(id, {
      status: 'completed',
      lastCountedDay: id === 'yesterday' ? 9 : 10,
    }),
  );
  const result = await new GetChallengesUseCase(
    { getActiveChallenges: async () => ok(catalog) },
    new InMemoryParticipation(progress),
    () => 10,
  ).execute();

  expect(result).toMatchObject(
    ok([
      { id: 'read', doneToday: true },
      { id: 'yesterday', doneToday: false },
      { id: 'streak', doneToday: false },
    ]),
  );
});

const joinedHabit = {
  ...dailyHabit,
  participation: 'active' as const,
  progress: 0,
  isEnded: false,
  daysLeft: 1,
  doneToday: false,
};
const receipt = {
  awarded: 8,
  bonus: 0,
  total: 18,
  progress: 1,
  status: 'active' as const,
};

class InMemoryDailyHabits implements DailyHabitRepository {
  claims: { challengeId: string; day: number }[] = [];

  async logDone(challengeId: string, day: number) {
    this.claims.push({ challengeId, day });
    return ok(receipt);
  }

  async getHabitPointsForDay(day: number) {
    return ok(day === 10 ? 17 : 0);
  }
}

describe('LogDailyHabitUseCase', () => {
  it.each([
    ['not joined', { participation: 'notJoined' }, 10, 'VALIDATION_ERROR'],
    ['already done', { doneToday: true }, 10, 'CONFLICT'],
    ['ended', { isEnded: true }, 11, 'VALIDATION_ERROR'],
    ['not started', {}, 4, 'VALIDATION_ERROR'],
    ['inactive', { active: false }, 10, 'VALIDATION_ERROR'],
    ['completed', { participation: 'completed' }, 10, 'VALIDATION_ERROR'],
    ['streak challenge', { type: 'checkins' }, 10, 'VALIDATION_ERROR'],
  ] as const)(
    'does not send a claim when %s',
    async (_, overrides, day, code) => {
      const repository = new InMemoryDailyHabits();
      const useCase = new LogDailyHabitUseCase(repository, () => day);

      expect(
        await useCase.execute({ ...joinedHabit, ...overrides }),
      ).toMatchObject({
        ok: false,
        error: { code },
      });
      expect(repository.claims).toEqual([]);
    },
  );

  it('sends today’s local epoch day and returns the server receipt', async () => {
    const repository = new InMemoryDailyHabits();
    const useCase = new LogDailyHabitUseCase(repository, () => 10);

    expect(await useCase.execute(joinedHabit)).toEqual(ok(receipt));
    expect(repository.claims).toEqual([{ challengeId: 'read', day: 10 }]);
  });
});

it('reads habit points for the current local day on each request', async () => {
  let today = 10;
  const useCase = new GetTodayHabitPointsUseCase(
    new InMemoryDailyHabits(),
    () => today,
  );

  expect(await useCase.execute()).toEqual(ok(17));
  today++;
  expect(await useCase.execute()).toEqual(ok(0));
});

it.each([
  ['functions/already-exists', 'CONFLICT'],
  ['functions/resource-exhausted', 'RATE_LIMITED'],
  ['functions/failed-precondition', 'VALIDATION_ERROR'],
  ['functions/invalid-argument', 'VALIDATION_ERROR'],
  ['functions/not-found', 'NOT_FOUND'],
  ['functions/unauthenticated', 'UNAUTHORIZED'],
  ['permission-denied', 'UNAUTHORIZED'],
  ['functions/unavailable', 'NETWORK_ERROR'],
  [123, 'NETWORK_ERROR'],
])('translates the callable error %s to %s', (code, translated) => {
  expect(translateDailyHabitError({ code }).code).toBe(translated);
});

it('splits daily and streak cards into sections in display order', () => {
  const checkins = { ...joinedHabit, ...challenge('checkins') };
  const cleanRun = { ...checkins, id: 'clean', type: 'cleanRun' as const };

  expect(getChallengeSections([checkins, joinedHabit, cleanRun])).toEqual([
    { key: 'daily', data: [joinedHabit] },
    { key: 'streak', data: [checkins, cleanRun] },
  ]);
  expect(getChallengeSections([checkins])).toEqual([
    { key: 'streak', data: [checkins] },
  ]);
  expect(getChallengeSections([])).toEqual([]);
});
