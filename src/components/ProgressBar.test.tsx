import { render, screen } from '@testing-library/react-native';

import { ProgressBar } from '@/components';

describe('ProgressBar', () => {
  it.each([
    [0, 0],
    [0.254, 25],
    [1, 100],
    [-1, 0],
    [3, 100],
    [Number.POSITIVE_INFINITY, 100],
    [Number.NaN, 0],
  ])('reports progress %p as %p percent', async (progress, now) => {
    await render(<ProgressBar label="Painting progress" progress={progress} />);
    expect(screen.getByRole('progressbar', { name: 'Painting progress' })).toHaveAccessibilityValue(
      {
        min: 0,
        max: 100,
        now,
      },
    );
  });

  it('can describe progress in words', async () => {
    await render(<ProgressBar label="Painting progress" progress={0.5} valueText="Step 3 of 6" />);
    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ text: 'Step 3 of 6' });
  });
});
