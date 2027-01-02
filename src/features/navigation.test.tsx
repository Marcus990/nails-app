import { userEvent } from '@testing-library/react-native';
import { renderRouter, screen, testRouter } from 'expo-router/testing-library';

const APP_DIR = 'src/app';

describe('navigation', () => {
  it('opens on the Discover tab', async () => {
    await renderRouter(APP_DIR);
    expect(screen).toHavePathname('/');
    expect(screen.getByRole('header', { name: 'More to paint' })).toBeOnTheScreen();
  });

  it.each([
    ['/photo', 'Create'],
    ['/sets', 'My sets'],
    ['/you', 'You'],
    ['/guide/cherry-bows', 'Guide'],
    ['/paint/set-1', 'Paint'],
    ['/trace/set-1', 'Trace'],
    ['/settings', 'Settings'],
  ])('shows the screen for %s', async (initialUrl, title) => {
    await renderRouter(APP_DIR, { initialUrl });
    expect(screen).toHavePathname(initialUrl);
    expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
  });

  it('shows the screen for a saved set', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/set/set-1' });
    expect(screen).toHavePathname('/set/set-1');
    expect(await screen.findByRole('header', { name: 'Set not found' })).toBeOnTheScreen();
  });

  it('opens settings from You and goes back', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/you' });
    await userEvent.press(screen.getByRole('button', { name: 'Polish and nail sizes' }));
    expect(screen).toHavePathname('/settings');
    await testRouter.back();
    expect(screen).toHavePathname('/you');
  });

  it('goes back to the tabs from a deep link', async () => {
    await renderRouter(APP_DIR, { initialUrl: '/paint/set-1' });
    await testRouter.back();
    expect(screen).toHavePathname('/');
  });
});
