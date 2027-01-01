import { topCoat } from '@/domain/sharedSteps';
import type { Guide, Mark, Point } from '@/domain/types';

import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';

const heart = (center: Point, radius: number): Mark => ({ kind: 'heart', center, radius });
const checks: Mark = { kind: 'checks', columns: 4 };
const nailCenter = { x: 0.5, y: 0.5 };

export const checkerHeart: Guide = {
  id: 'checker-heart',
  title: 'Checker Heart',
  source: 'catalogue',
  theme: 'retro',
  difficulty: 'medium',
  minutes: 70,
  shape: 'squoval',
  length: 'medium',
  swatches: [
    { id: 'cream', name: 'Vanilla cream', hex: '#FFF5E6' },
    { id: 'pink', name: 'Bubblegum', hex: '#F48FB1' },
    { id: 'red', name: 'Diner red', hex: '#D32B3A' },
  ],
  steps: [
    baseCoats(
      'Paint the thumb, middle and ring nails {cream}, the index nail {pink} and the pinky {red}. Use two thin coats and let each one set.',
    ),
    {
      id: 'checks',
      title: 'Paint the checks',
      instruction:
        'On the thumb and middle nails, mark a light grid four squares wide. Outline every second square in thin {pink} lines, then fill it in.',
      tip: 'Start with a row in the middle of the nail and work outwards. Uneven squares are easiest to hide at the sides.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'hearts',
      title: 'Add the hearts',
      instruction:
        'For each heart, press two dots side by side, then drag both down to meet in a point. Paint one large {red} heart on the thumb and ring nails, and three small {cream} hearts on the index nail.',
      tip: 'If the {red} looks patchy over the checks, let it set and paint a second thin coat.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    {
      id: 'small-hearts',
      title: 'Layer the small hearts',
      instruction:
        'Once the large hearts have set, paint a smaller {pink} heart inside the one on the ring nail, then add a {cream} heart near the cuticle of the pinky.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    topCoat(
      'Apply a thin glossy top coat, floating the brush over the checks so the lines stay crisp. Seal the free edge.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...paint('base', 'cream', { kind: 'fill' }),
        ...paint('checks', 'pink', checks),
        ...paint('hearts', 'red', heart(nailCenter, 0.38)),
      ],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'pink', { kind: 'fill' }),
        ...paint('hearts', 'cream', [
          heart({ x: 0.32, y: 0.24 }, 0.17),
          heart({ x: 0.68, y: 0.5 }, 0.17),
          heart({ x: 0.32, y: 0.76 }, 0.17),
        ]),
      ],
    },
    {
      finger: 'middle',
      layers: [...paint('base', 'cream', { kind: 'fill' }), ...paint('checks', 'pink', checks)],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'cream', { kind: 'fill' }),
        ...paint('hearts', 'red', heart(nailCenter, 0.43)),
        ...paint('small-hearts', 'pink', heart(nailCenter, 0.24)),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'red', { kind: 'fill' }),
        ...paint('small-hearts', 'cream', heart({ x: 0.5, y: 0.78 }, 0.19)),
      ],
    },
  ],
};
