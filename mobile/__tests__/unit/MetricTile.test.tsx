import React from 'react';
import { Text } from 'react-native';
import { act, create, ReactTestRenderer } from 'react-test-renderer';
import { MetricTile } from '@core/ui/MetricTile';

jest.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  StyleSheet: { create: (styles: unknown) => styles },
}));

jest.mock('@core/theme', () => ({
  useTheme: () => ({
    theme: jest.requireActual('@core/theme/themes').THEMES.kineticDark,
  }),
}));

it('allows recovery metric labels and stages to wrap', async () => {
  const label = 'Sensibilidad a la dopamina';
  const stage = 'Receptores renovados';
  let renderer!: ReactTestRenderer;

  await act(async () => {
    renderer = create(
      <MetricTile label={label} value="100%" subtitle={stage} />,
    );
  });

  try {
    const text = renderer.root.findAllByType(Text);
    for (const content of [label, stage]) {
      const node = text.find(item => item.props.children === content);
      expect(node).toBeDefined();
      expect(node?.props.numberOfLines ?? 0).toBe(0);
    }
  } finally {
    await act(async () => renderer.unmount());
  }
});
