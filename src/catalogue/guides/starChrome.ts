import { topCoat } from '@/domain/sharedSteps';
import type { Guide, Layer, Mark, Point } from '@/domain/types';

import { dots } from '../builders/dots';
import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';
import { curve } from '../builders/strokes';

const star = (center: Point, radius: number): Mark => ({ kind: 'star', center, radius, points: 4 });

/** Silver with a darker tip and a bright cuticle end, the way chrome reflects a room. */
const chromeBase: Layer[] = [
  ...paint('base', 'chrome', { kind: 'fill' }),
  ...paint('shade', 'steel', { kind: 'fill' }, { fade: { from: 'tip', extent: 1 } }),
  ...paint('shade', 'light', { kind: 'fill' }, { fade: { from: 'cuticle', extent: 0.9 } }),
];

/** A slim reflection down the left side, following the edge of the nail. */
const reflection = curve({ x: 0.27, y: 0.24 }, { x: 0.1, y: 0.5 }, { x: 0.14, y: 0.82 }, 0.06);

export const starChrome: Guide = {
  id: 'star-chrome',
  title: 'Star Chrome',
  source: 'catalogue',
  theme: 'party',
  difficulty: 'medium',
  minutes: 70,
  shape: 'almond',
  length: 'medium',
  swatches: [
    { id: 'chrome', name: 'Liquid silver', hex: '#BCC3D1' },
    { id: 'steel', name: 'Steel shadow', hex: '#6F7990' },
    { id: 'light', name: 'Bright silver', hex: '#F4F7FC' },
    { id: 'night', name: 'Night navy', hex: '#171C3A' },
  ],
  steps: [
    baseCoats(
      'Paint the thumb and middle nails {chrome} and the other three {night}. Use two thin coats, brush the {chrome} from cuticle to tip in single strokes, and let each coat set.',
      'Metallic polish shows brush marks. Do not go back over it once it starts to set.',
    ),
    {
      id: 'shade',
      title: 'Shade the {chrome}',
      instruction:
        'On the {chrome} nails, sponge a little {steel} at the tip and {light} at the cuticle. Tap lightly so both melt into the middle.',
      tools: ['sponge'],
      needsSetting: true,
    },
    {
      id: 'stars',
      title: 'Paint the stars',
      instruction:
        'For each star, draw a fine cross, then curve the sides in to join the four points. Paint {night} stars on the thumb and {chrome} stars on the index and ring nails.',
      tip: 'Start each point at the middle and lift the brush as you pull out. That keeps the ends sharp.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'glints',
      title: 'Add the glints',
      instruction:
        'Place a few tiny {light} dots between the stars on the index and ring nails, and three in a line near the cuticle of the pinky. On the middle nail, use a liner brush to pull one slim {light} curve down the left side.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    topCoat(
      'Apply a thin high-gloss top coat and seal the free edge. Test it on a spare tip first, because some top coats dull metallic polish.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...chromeBase,
        ...paint('stars', 'night', [
          star({ x: 0.44, y: 0.42 }, 0.4),
          star({ x: 0.72, y: 0.66 }, 0.24),
          star({ x: 0.36, y: 0.8 }, 0.18),
        ]),
      ],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'night', { kind: 'fill' }),
        ...paint('stars', 'chrome', [
          star({ x: 0.5, y: 0.25 }, 0.24),
          star({ x: 0.68, y: 0.52 }, 0.26),
          star({ x: 0.34, y: 0.76 }, 0.28),
        ]),
        ...paint(
          'glints',
          'light',
          dots(
            [
              { x: 0.32, y: 0.42 },
              { x: 0.7, y: 0.74 },
              { x: 0.44, y: 0.56 },
            ],
            0.028,
          ),
        ),
      ],
    },
    {
      finger: 'middle',
      layers: [...chromeBase, ...paint('glints', 'light', reflection)],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'night', { kind: 'fill' }),
        ...paint('stars', 'chrome', star({ x: 0.5, y: 0.5 }, 0.48)),
        ...paint(
          'glints',
          'light',
          dots(
            [
              { x: 0.5, y: 0.5 },
              { x: 0.72, y: 0.34 },
              { x: 0.28, y: 0.66 },
              { x: 0.7, y: 0.7 },
              { x: 0.34, y: 0.3 },
            ],
            0.03,
          ),
        ),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'night', { kind: 'fill' }),
        ...paint(
          'glints',
          'light',
          dots(
            [
              { x: 0.5, y: 0.72 },
              { x: 0.5, y: 0.79 },
              { x: 0.5, y: 0.86 },
            ],
            0.035,
          ),
        ),
      ],
    },
  ],
};
