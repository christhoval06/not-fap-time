import React from 'react';
import { AccessibilityInfo, Animated } from 'react-native';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { StreakRing } from '@features/streak/presentation/components/StreakRing';

jest.mock('react-native', () => ({
  AccessibilityInfo: {
    isReduceMotionEnabled: jest.fn(),
    addEventListener: () => ({ remove: jest.fn() }),
  },
  Animated: {
    createAnimatedComponent: (component: unknown) => component,
    Value: jest.fn(() => ({ setValue: jest.fn(), interpolate: jest.fn() })),
    timing: jest.fn(() => ({ start: jest.fn(), stop: jest.fn() })),
  },
  Easing: { out: jest.fn(), cubic: jest.fn() },
  StyleSheet: { create: (styles: unknown) => styles },
  Text: 'Text',
  View: 'View',
}));

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Circle: 'Circle',
  Defs: 'Defs',
  LinearGradient: 'LinearGradient',
  Stop: 'Stop',
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('@core/theme', () => ({
  useTheme: () => ({
    theme: jest.requireActual('@core/theme/themes').THEMES.kineticDark,
  }),
}));

const readReducedMotion = jest.mocked(AccessibilityInfo.isReduceMotionEnabled);
const timing = jest.mocked(Animated.timing);
let renderer: ReactTestRenderer;

afterEach(async () => {
  await act(async () => renderer.unmount());
  jest.clearAllMocks();
});

it('animates milestone progress on entry and retargets it when the streak changes', async () => {
  readReducedMotion.mockResolvedValue(false);

  await act(async () => {
    renderer = create(<StreakRing days={3} />);
  });
  expect(timing).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ toValue: 3 / 7 }),
  );

  await act(async () => renderer.update(<StreakRing days={7} />));
  const currentValue = timing.mock.calls[0][0];
  expect(timing).toHaveBeenLastCalledWith(
    currentValue,
    expect.objectContaining({ toValue: 0.5 }),
  );
  expect(timing.mock.results[0].value.stop).toHaveBeenCalledTimes(1);

  await act(async () => renderer.update(<StreakRing days={0} />));
  expect(timing).toHaveBeenLastCalledWith(
    currentValue,
    expect.objectContaining({ toValue: 0 }),
  );
});

it('waits for the Reduce Motion preference and skips animation if enabled', async () => {
  let resolveReducedMotion!: (value: boolean) => void;
  readReducedMotion.mockReturnValue(
    new Promise(resolve => {
      resolveReducedMotion = resolve;
    }),
  );

  await act(async () => {
    renderer = create(<StreakRing days={3} />);
  });
  expect(readReducedMotion).toHaveBeenCalledTimes(1);
  expect(timing).not.toHaveBeenCalled();

  await act(async () => resolveReducedMotion(true));
  const progress = jest.mocked(Animated.Value).mock.results[0].value;
  expect(progress.setValue).toHaveBeenLastCalledWith(3 / 7);

  await act(async () => renderer.update(<StreakRing days={0} />));
  expect(progress.setValue).toHaveBeenLastCalledWith(0);
  expect(timing).not.toHaveBeenCalled();
});
