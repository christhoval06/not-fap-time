import React from 'react';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { container } from '@core/di/container';
import { AppError, err, ok, Result } from '@core/errors/AppError';
import { ChallengeWithProgress } from '@features/challenges/domain/entities/ChallengeWithProgress';
import { DailyHabitLog } from '@features/challenges/domain/entities/DailyHabitLog';
import { useChallenges } from '@features/challenges/presentation/hooks/useChallenges';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: jest.requireActual('react').useEffect,
}));

jest.mock('react-native', () => ({
  AppState: { addEventListener: () => ({ remove: () => {} }) },
}));

jest.mock('@core/di/container', () => ({
  container: {
    challenges: {
      getChallenges: { execute: jest.fn() },
      getMyPoints: { execute: jest.fn() },
      getTodayHabitPoints: { execute: jest.fn() },
      logDailyHabit: { execute: jest.fn() },
    },
  },
}));

const habit: ChallengeWithProgress = {
  id: 'read',
  title: { en: 'Read' },
  description: { en: 'Read a book' },
  type: 'daily',
  category: 'reading',
  active: true,
  pointsPerDay: 8,
  points: 10,
  target: 1,
  startDay: 5,
  endDay: 10,
  progress: 0,
  participation: 'active',
  doneToday: false,
  isEnded: false,
  daysLeft: 1,
};

it('optimistically marks done, rolls back on rejection, and refreshes points on success', async () => {
  const readChallenges = jest.mocked(
    container.challenges.getChallenges.execute,
  );
  const readHabitPoints = jest.mocked(
    container.challenges.getTodayHabitPoints.execute,
  );
  const logDone = jest.mocked(container.challenges.logDailyHabit.execute);
  readChallenges.mockResolvedValue(ok([habit]));
  readHabitPoints.mockResolvedValue(ok(0));
  const readPoints = jest.mocked(container.challenges.getMyPoints.execute);
  readPoints.mockResolvedValue(ok(10));

  let resolveClaim!: (result: Result<DailyHabitLog>) => void;
  logDone.mockImplementation(
    () =>
      new Promise(resolve => {
        resolveClaim = resolve;
      }),
  );

  let view!: ReturnType<typeof useChallenges>;
  function Harness() {
    view = useChallenges();
    return null;
  }

  let renderer!: ReactTestRenderer;
  await act(async () => {
    renderer = create(<Harness />);
  });

  try {
    await act(async () => {
      void view.markDone(habit);
    });
    expect(view.sections[0].data[0].doneToday).toBe(true);

    await act(async () => {
      void view.markDone(habit);
    });
    expect(logDone).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveClaim(err(new AppError('RATE_LIMITED', 'Daily cap reached')));
    });
    expect(view.sections[0].data[0].doneToday).toBe(false);
    expect(view.actionErrorFor('read')).toBe('habitLimit');

    await act(async () => {
      void view.markDone(habit);
    });
    const completed = {
      ...habit,
      doneToday: true,
      progress: 1,
      participation: 'completed' as const,
    };
    readChallenges.mockResolvedValue(ok([completed]));
    readHabitPoints.mockResolvedValue(ok(8));
    readPoints.mockResolvedValue(
      err(new AppError('NETWORK_ERROR', 'Could not load points')),
    );
    await act(async () => {
      resolveClaim(
        ok({
          awarded: 18,
          bonus: 10,
          total: 28,
          progress: 1,
          status: 'completed',
        }),
      );
    });

    expect(view.sections[0].data[0]).toEqual(completed);
    expect(view.habitPoints).toBe(8);
    expect(view.points).toBe(28);
    expect(view.actionErrorFor('read')).toBeUndefined();
  } finally {
    await act(async () => renderer.unmount());
  }
});
