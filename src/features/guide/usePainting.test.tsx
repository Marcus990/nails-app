import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

import { AppText, Button } from '@/components';
import { buildGuide } from '@/domain/testing/buildGuide';
import { LibraryProvider, useLibrary } from '@/library';

import { usePainting } from './usePainting';

const guide = buildGuide();

/** Runs an action twice in one event, like a double tap that lands before React draws again. */
function DoubleTaps() {
  const { sets } = useLibrary();
  const { status, start, resume } = usePainting(guide);
  const twice = (action?: () => void) => () => {
    action?.();
    action?.();
  };
  return (
    <>
      <AppText>{`${sets.length} saved, ${status}`}</AppText>
      <Button label="Start twice" onPress={twice(start)} />
      <Button label="Resume twice" onPress={twice(resume)} />
    </>
  );
}

describe('usePainting', () => {
  it('saves and opens one set per double tap', async () => {
    const { getPathname } = await renderRouter(
      { index: DoubleTaps, 'paint/[setId]': () => <AppText>Painting</AppText> },
      { wrapper: LibraryProvider },
    );
    await screen.findByText('0 saved, ready');

    await userEvent.press(screen.getByRole('button', { name: 'Start twice' }));
    const paintPath = getPathname();
    expect(paintPath).toMatch(/^\/paint\/.+/);
    await testRouter.back();
    expect(screen).toHavePathname('/');
    expect(screen.getByText('1 saved, ready')).toBeOnTheScreen();

    await userEvent.press(screen.getByRole('button', { name: 'Resume twice' }));
    expect(screen).toHavePathname(paintPath);
    await testRouter.back();
    expect(screen).toHavePathname('/');
    expect(screen.getByText('1 saved, ready')).toBeOnTheScreen();
  });
});
