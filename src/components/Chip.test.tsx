import { render, screen, userEvent } from '@testing-library/react-native';

import { Chip } from '@/components';
import { touchTarget } from '@/theme';

describe('Chip', () => {
  it.each([true, false])('reports whether it is selected (%s)', async (selected) => {
    await render(<Chip label="Almond" onPress={jest.fn()} selected={selected} />);
    expect(screen.getByRole('button', { name: 'Almond', selected })).toBeOnTheScreen();
  });

  it('responds to presses, also when already selected', async () => {
    const onPress = jest.fn();
    await render(<Chip label="Almond" onPress={onPress} selected />);
    await userEvent.press(screen.getByRole('button', { name: 'Almond' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('has a touch target of at least 44 points', async () => {
    await render(<Chip label="S" onPress={jest.fn()} />);
    expect(screen.getByRole('button')).toHaveStyle({
      minHeight: touchTarget.minimum,
      minWidth: touchTarget.minimum,
    });
  });
});
