import React, { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { container } from '@core/di/container';
import { ok } from '@core/errors/AppError';
import type { Group } from '@features/groups/domain/entities/Group';
import { useFeedComposer } from '@features/feed/presentation/hooks/useFeedComposer';

jest.mock('@react-navigation/native', () => {
  const react = jest.requireActual<typeof import('react')>('react');
  return {
    useFocusEffect: (effect: React.EffectCallback) =>
      react.useEffect(effect, [effect]),
  };
});

jest.mock('@core/di/container', () => ({
  container: {
    groups: {
      getMyGroups: { execute: jest.fn() },
    },
    streak: {
      getStreak: { execute: jest.fn() },
    },
    feed: {
      publishPost: jest.fn(),
    },
  },
}));

const groups = jest.mocked(container.groups.getMyGroups.execute);
const streak = jest.mocked(container.streak.getStreak.execute);
const publish = jest.mocked(container.feed.publishPost);

const makeSquad = (id: string): Group => ({
  id,
  name: id,
  keyVersion: 1,
  keyBootstrapKeyId: null,
  createdAt: new Date(),
  memberIds: ['me'],
});

let mounted: ReactTestRenderer | undefined;
let page: ReturnType<typeof useFeedComposer>;
const done = () => {};

function Composer() {
  const state = useFeedComposer(undefined, done);
  useEffect(() => {
    page = state;
  }, [state]);
  return null;
}

beforeEach(() => {
  jest.resetAllMocks();
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  publish.mockResolvedValue(undefined);
});

afterEach(async () => {
  await act(async () => mounted?.unmount());
  mounted = undefined;
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});

it('requires a new selection if the squad shown while drafting disappears', async () => {
  const alpha = makeSquad('alpha');
  const beta = makeSquad('beta');
  groups.mockResolvedValueOnce(ok([alpha])).mockResolvedValueOnce(ok([beta]));
  streak.mockResolvedValue(
    ok({
      currentDays: 45,
      bestDays: 45,
      lastCheckInDate: null,
      updatedAt: new Date(),
    }),
  );

  await act(async () => {
    mounted = create(<Composer />);
  });
  expect(page.squad?.id).toBe('alpha');
  await act(async () => page.changeText('Squad update'));
  await act(async () => page.fetchGroups());
  expect(page.squad).toBeUndefined();
  expect(page.canSubmit).toBe(false);
  await act(async () => page.submit());
  expect(publish).not.toHaveBeenCalled();

  await act(async () => page.selectSquad('beta'));
  await act(async () => page.submit());
  expect(publish).toHaveBeenCalledWith('beta', {
    text: 'Squad update',
    streakDay: 45,
  });
});

it('waits for the default-on streak, while allowing an explicit opt-out', async () => {
  groups.mockResolvedValue(ok([makeSquad('alpha')]));
  streak.mockImplementation(() => new Promise(() => {}));

  await act(async () => {
    mounted = create(<Composer />);
  });
  await act(async () => page.changeText('Squad update'));
  expect(page.includeStreak).toBe(true);
  expect(page.canSubmit).toBe(false);
  await act(async () => page.setIncludeStreak(false));
  expect(page.canSubmit).toBe(true);
  await act(async () => page.submit());
  expect(publish).toHaveBeenCalledWith('alpha', { text: 'Squad update' });
});
