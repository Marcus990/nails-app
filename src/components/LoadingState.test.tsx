import { render, screen } from '@testing-library/react-native';

import { LoadingState } from '@/components';

it('says what is loading', async () => {
  await render(<LoadingState label="Loading settings" />);
  expect(screen.getByLabelText('Loading settings')).toBeOnTheScreen();
});
