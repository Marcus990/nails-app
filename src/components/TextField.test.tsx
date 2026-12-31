import { render, screen, userEvent } from '@testing-library/react-native';

import { TextField } from './TextField';

describe('TextField', () => {
  it('is found by its label and passes on what is typed', async () => {
    const onChangeText = jest.fn();
    await render(<TextField label="Name" value="" onChangeText={onChangeText} />);
    await userEvent.type(screen.getByLabelText('Name'), 'A');
    expect(onChangeText).toHaveBeenCalledWith('A');
  });
});
