import AsyncStorage from '@react-native-async-storage/async-storage';
import { renderRouter, screen } from 'expo-router/testing-library';

import { getGuide } from '@/catalogue';
import type { Guide } from '@/domain/types';
import { buildSet, storeSets } from '@/library/testing/storeSets';

const cherryMilk = getGuide('cherry-milk')!;
const recoloured: Guide = {
  ...cherryMilk,
  swatches: cherryMilk.swatches.map((swatch) =>
    swatch.id === 'cherry' ? { ...swatch, name: 'Emerald', hex: '#0F8A5F' } : swatch,
  ),
};

async function open(path: string, guide: Guide) {
  await storeSets([buildSet({ guide, completedStepIds: ['base'] })]);
  await renderRouter('src/app', { initialUrl: path });
}

beforeEach(() => AsyncStorage.clear());

describe('step text of a set with a changed colour', () => {
  it('names the new colour while painting, on screen and in the picture', async () => {
    await open('/paint/set-1', recoloured);
    expect(await screen.findByRole('header', { name: 'Add the emerald tips' })).toBeOnTheScreen();
    expect(screen.getByText(/paint a curved emerald tip/)).toBeOnTheScreen();
    expect(
      screen.getByLabelText('Your set after this step: Add the emerald tips'),
    ).toBeOnTheScreen();
  });

  it('names the new colour while tracing', async () => {
    await open('/trace/set-1?stepId=tips', recoloured);
    expect(await screen.findByRole('button', { name: '2. Add the emerald tips' })).toBeSelected();
    expect(
      screen.getByRole('image', { name: /life size.*Add the emerald tips/ }),
    ).toBeOnTheScreen();
  });

  it('shows sets saved with plain text as they were', async () => {
    const steps = cherryMilk.steps.map((step) =>
      step.id === 'tips' ? { ...step, title: 'Add the red tips', instruction: 'A red tip.' } : step,
    );
    await open('/paint/set-1', { ...recoloured, steps });
    expect(await screen.findByRole('header', { name: 'Add the red tips' })).toBeOnTheScreen();
    expect(screen.getByText('A red tip.')).toBeOnTheScreen();
  });
});
