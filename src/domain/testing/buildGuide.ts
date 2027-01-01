import type { Guide } from '../types';

/** A small valid guide for tests. Pass overrides for the parts a test cares about. */
export function buildGuide(overrides: Partial<Guide> = {}): Guide {
  return {
    id: 'test-guide',
    title: 'Test guide',
    source: 'catalogue',
    theme: 'sweet',
    difficulty: 'easy',
    minutes: 30,
    shape: 'almond',
    length: 'medium',
    swatches: [
      { id: 'pink', name: 'Milky pink', hex: '#F6CFD8' },
      { id: 'red', name: 'Cherry red', hex: '#B3122D' },
    ],
    steps: [
      {
        id: 'base',
        title: 'Paint the base',
        instruction: 'Apply two thin coats.',
        tools: ['polish-brush'],
        needsSetting: true,
      },
      {
        id: 'dots',
        title: 'Add the dots',
        instruction: 'Press the dots on lightly.',
        tools: ['dotting-tool'],
        needsSetting: true,
      },
    ],
    nails: [
      {
        finger: 'index',
        layers: [
          { stepId: 'base', swatchId: 'pink', mark: { kind: 'fill' } },
          {
            stepId: 'dots',
            swatchId: 'red',
            mark: { kind: 'dots', centers: [{ x: 0.5, y: 0.5 }], radius: 0.1 },
          },
        ],
      },
    ],
    ...overrides,
  };
}
