import { topCoat } from '@/domain/sharedSteps';
import type { Guide, Mark } from '@/domain/types';

import { staggeredDots } from '../builders/dots';
import { leaf } from '../builders/flowers';
import { blueberries } from '../builders/fruit';
import { paint } from '../builders/layers';
import { MEDIUM_NAIL_ASPECT } from '../builders/nailSpace';
import { baseCoats } from '../builders/steps';

const CHECK_COLUMNS = 4;
const bandWidth = 1 / (2 * CHECK_COLUMNS);

/** Vertical and horizontal stripes spaced alike, so that every check is square. */
const verticalStripes: Mark = {
  kind: 'bands',
  direction: 'vertical',
  count: CHECK_COLUMNS,
  width: bandWidth,
};
const horizontalStripes: Mark = {
  kind: 'bands',
  direction: 'horizontal',
  count: Math.round(CHECK_COLUMNS * MEDIUM_NAIL_ASPECT),
  width: bandWidth,
};
/** Half-strength polish: two stripes crossing give the darker square of real gingham. */
const sheer = { opacity: 0.5 };

const cluster = blueberries([
  { center: { x: 0.36, y: 0.42 }, radius: 0.21 },
  { center: { x: 0.67, y: 0.5 }, radius: 0.2 },
  { center: { x: 0.41, y: 0.61 }, radius: 0.2 },
]);
const thumbBerries = blueberries([
  { center: { x: 0.4, y: 0.7 }, radius: 0.2 },
  { center: { x: 0.66, y: 0.79 }, radius: 0.17 },
]);

export const blueberryGingham: Guide = {
  id: 'blueberry-gingham',
  title: 'Blueberry Gingham',
  source: 'catalogue',
  theme: 'retro',
  difficulty: 'medium',
  minutes: 80,
  shape: 'squoval',
  length: 'medium',
  swatches: [
    { id: 'cream', name: 'Picnic cream', hex: '#FDF9F0' },
    { id: 'gingham', name: 'Gingham blue', hex: '#5F86D0' },
    { id: 'berry', name: 'Blueberry', hex: '#3A4C8F' },
    { id: 'crown', name: 'Berry ink', hex: '#1F2A57' },
    { id: 'leaf', name: 'Leaf green', hex: '#5C8F57' },
  ],
  steps: [
    baseCoats(
      'Paint the index nail {berry}, the pinky {gingham} and the other three {cream}. Use two thin coats and let each one set fully before you draw on it.',
    ),
    {
      id: 'vertical',
      title: 'Paint the long stripes',
      instruction:
        'Thin the {gingham} with matching clear polish or clear gel until it is see-through. On the thumb and ring nails, paint four even stripes from cuticle to tip.',
      tip: 'Leave gaps the same width as the stripes. Place the two middle stripes first.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'horizontal',
      title: 'Cross the stripes',
      instruction:
        'Once the first stripes have set, paint the same sheer {gingham} across the nail with matching gaps. The checks turn darker wherever two stripes overlap.',
      tip: 'If the first stripes smear, stop and let them set for longer.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'berries',
      title: 'Add the blueberries',
      instruction:
        'Use a large dotting tool to press on three touching {berry} dots on the middle nail and two near the cuticle of the thumb. Circle the tool gently to widen each dot.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    {
      id: 'details',
      title: 'Add crowns and leaves',
      instruction:
        'Paint a tiny {crown} star in the centre of each berry with short strokes outwards from the middle. Add leaves in {leaf} at the edge of each bunch.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'highlights',
      title: 'Add the highlights',
      instruction:
        'Draw a short {cream} curve on the upper left of each berry. Paint an even pattern of {cream} dots over the index nail.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    topCoat(
      'Apply a thin glossy top coat in light strokes and seal the free edge. Pressing hard can blur the crisp stripes.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...paint('base', 'cream', { kind: 'fill' }),
        ...paint('vertical', 'gingham', verticalStripes, sheer),
        ...paint('horizontal', 'gingham', horizontalStripes, sheer),
        ...paint('berries', 'berry', thumbBerries.fruit),
        ...paint('details', 'crown', thumbBerries.crowns),
        ...paint('details', 'leaf', [
          leaf({ x: 0.56, y: 0.64 }, 25, 0.28),
          leaf({ x: 0.58, y: 0.66 }, 75, 0.28),
        ]),
        ...paint('highlights', 'cream', thumbBerries.shine),
      ],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'berry', { kind: 'fill' }),
        ...paint('highlights', 'cream', staggeredDots({ columns: 3, rows: 7, radius: 0.045 })),
      ],
    },
    {
      finger: 'middle',
      layers: [
        ...paint('base', 'cream', { kind: 'fill' }),
        ...paint('berries', 'berry', cluster.fruit),
        ...paint('details', 'crown', cluster.crowns),
        ...paint('details', 'leaf', [
          leaf({ x: 0.48, y: 0.32 }, -30, 0.32),
          leaf({ x: 0.52, y: 0.33 }, 35, 0.32),
        ]),
        ...paint('highlights', 'cream', cluster.shine),
      ],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'cream', { kind: 'fill' }),
        ...paint('vertical', 'gingham', verticalStripes, sheer),
        ...paint('horizontal', 'gingham', horizontalStripes, sheer),
      ],
    },
    {
      finger: 'pinky',
      layers: [...paint('base', 'gingham', { kind: 'fill' })],
    },
  ],
};
