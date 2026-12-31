import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';

import { Stepper } from './Stepper';

describe('Stepper', () => {
  it('names what each button does', async () => {
    const onDecrease = jest.fn();
    const onIncrease = jest.fn();
    await render(
      <Stepper
        label="Turn"
        valueText="10°"
        directions={['left', 'right']}
        onDecrease={onDecrease}
        onIncrease={onIncrease}
      />,
    );
    await userEvent.press(screen.getByLabelText('Turn: left'));
    expect(onDecrease).toHaveBeenCalledTimes(1);
    await userEvent.press(screen.getByLabelText('Turn: right'));
    expect(onIncrease).toHaveBeenCalledTimes(1);
  });

  it('is one adjustable control for VoiceOver, and stops at a limit', async () => {
    const onDecrease = jest.fn();
    await render(<Stepper label="Width" valueText="12 mm" onDecrease={onDecrease} />);
    const control = screen.getByRole('adjustable', { name: 'Width' });
    expect(control).toHaveAccessibilityValue({ text: '12 mm' });

    const adjust = (actionName: string) =>
      fireEvent(control, 'accessibilityAction', { nativeEvent: { actionName } });
    await adjust('decrement');
    await adjust('increment');
    expect(onDecrease).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Width: larger')).toBeDisabled();
  });
});
