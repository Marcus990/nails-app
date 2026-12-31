import { render, screen, userEvent } from '@testing-library/react-native';

import { ChipGroup } from '@/components';

const options = [
  { value: undefined, label: 'All steps' },
  { value: 'base', label: 'Base' },
  { value: 'dots', label: 'Dots' },
];

describe.each([true, false])('ChipGroup with scroll %s', (scroll) => {
  it('marks the chosen option and reports a new choice', async () => {
    const onChange = jest.fn();
    await render(
      <ChipGroup label="Step" options={options} value="base" onChange={onChange} scroll={scroll} />,
    );
    expect(screen.getByText('Step')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Base' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'All steps' })).not.toBeSelected();

    await userEvent.press(screen.getByRole('button', { name: 'All steps' }));
    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it('selects nothing when the value is not an option', async () => {
    await render(
      <ChipGroup
        label="Step"
        options={options}
        value="gone"
        onChange={jest.fn()}
        scroll={scroll}
      />,
    );
    screen.getAllByRole('button').forEach((chip) => expect(chip).not.toBeSelected());
  });
});
