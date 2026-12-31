import { render, screen, userEvent } from '@testing-library/react-native';

import { Button, ButtonRow } from '@/components';

describe('ButtonRow', () => {
  it('shows its buttons in order and skips missing ones', async () => {
    const onNext = jest.fn();
    await render(
      <ButtonRow widenLast>
        <Button label="Back" onPress={jest.fn()} />
        {false}
        <Button label="Next" onPress={onNext} />
      </ButtonRow>,
    );
    const labels = screen.getAllByRole('button').map(({ props }) => props.accessibilityLabel);
    expect(labels).toEqual(['Back', 'Next']);
    await userEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
