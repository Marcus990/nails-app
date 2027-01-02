import { render, screen, userEvent } from '@testing-library/react-native';

import { touchTarget } from '@/theme';

import { LinkRow } from './LinkRow';

describe('LinkRow', () => {
  it('is one button that says where it leads', async () => {
    const onPress = jest.fn();
    await render(<LinkRow title="Screen size" detail="For life-size outlines" onPress={onPress} />);
    const row = screen.getByRole('button', { name: 'Screen size' });
    expect(row).toHaveProp('accessibilityHint', 'For life-size outlines');
    expect(row).toHaveStyle({ minHeight: touchTarget.comfortable });
    await userEvent.press(row);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
