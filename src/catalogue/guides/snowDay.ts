import { topCoat } from '@/domain/sharedSteps';
import type { Guide, Mark } from '@/domain/types';

import { dots } from '../builders/dots';
import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';
import { firTree, snowdrift, snowflake } from '../builders/winter';

const largeFlake = snowflake({ x: 0.5, y: 0.5 }, 0.42, 0.05);
const indexFlakes = [
  ...snowflake({ x: 0.5, y: 0.26 }, 0.25, 0.035),
  ...snowflake({ x: 0.5, y: 0.72 }, 0.29, 0.038),
];
const forest: Mark[] = [
  ...firTree({ x: 0.36, y: 0.86 }, 0.86, 7, 0.038),
  ...firTree({ x: 0.76, y: 0.86 }, 0.56, 5, 0.034),
];

/** Snowfall gets finer towards the edges, so the eye rests on the scene. */
const thumbSnow = [
  dots(
    [
      { x: 0.66, y: 0.3 },
      { x: 0.3, y: 0.24 },
      { x: 0.52, y: 0.12 },
    ],
    0.04,
  ),
  dots(
    [
      { x: 0.8, y: 0.42 },
      { x: 0.14, y: 0.46 },
      { x: 0.62, y: 0.46 },
      { x: 0.46, y: 0.24 },
    ],
    0.025,
  ),
];
const ringSnow = dots(
  [
    { x: 0.5, y: 0.13 },
    { x: 0.25, y: 0.21 },
    { x: 0.76, y: 0.2 },
    { x: 0.24, y: 0.8 },
    { x: 0.76, y: 0.81 },
    { x: 0.5, y: 0.88 },
  ],
  0.03,
);
const pinkySnow = dots(
  [
    { x: 0.5, y: 0.14 },
    { x: 0.3, y: 0.29 },
    { x: 0.7, y: 0.36 },
    { x: 0.42, y: 0.5 },
    { x: 0.72, y: 0.6 },
  ],
  0.045,
);

export const snowDay: Guide = {
  id: 'snow-day',
  title: 'Snow Day',
  source: 'catalogue',
  theme: 'winter',
  difficulty: 'medium',
  minutes: 75,
  shape: 'squoval',
  length: 'medium',
  swatches: [
    { id: 'ice', name: 'Ice blue', hex: '#C3DFF0' },
    { id: 'dusk', name: 'Winter dusk', hex: '#5B85B5' },
    { id: 'pine', name: 'Midnight pine', hex: '#24425F' },
    { id: 'snow', name: 'Fresh snow', hex: '#FFFFFF' },
  ],
  steps: [
    baseCoats(
      'Paint the index and pinky nails {dusk}, the ring nail {pine} and the others {ice}. Use two thin coats and let each one set.',
    ),
    {
      id: 'fade',
      title: 'Sponge the evening sky',
      instruction:
        'On the thumb and middle nails, dab {dusk} onto a sponge and tap it on at the tip. Use less pressure as you move down so it fades into the {ice}.',
      tip: 'Blot the sponge on paper first. A sponge that is too wet leaves bubbles.',
      tools: ['sponge'],
      needsSetting: true,
    },
    {
      id: 'trees',
      title: 'Paint the fir trees',
      instruction:
        'On the thumb, draw a thin upright {pine} line for each trunk. Flick short branches down and out from it, making each pair wider than the one above.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'drifts',
      title: 'Lay the snowdrifts',
      instruction:
        'With {snow}, paint a curved drift across the cuticle end of the thumb and pinky nails, covering the feet of the trees. Leave a tiny gap at the skin.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'flakes',
      title: 'Draw the snowflakes',
      instruction:
        'On the index and ring nails, cross three thin lines in {snow} at one point to make six even arms. Add a small V halfway along each arm, opening outwards.',
      tip: 'Paint the upright line first, then the two slanted ones. Wipe the brush between flakes to keep the lines fine.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'snowfall',
      title: 'Add falling snow',
      instruction:
        'Dot loose flakes in {snow} on the thumb, ring and pinky nails. Use two sizes on the thumb and leave uneven gaps so it looks like it is falling.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    topCoat(
      'Apply a thin glossy top coat with light strokes, and seal the free edge. Make sure the lines in {snow} have set fully first, because they smudge easily.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...paint('base', 'ice', { kind: 'fill' }),
        ...paint('fade', 'dusk', { kind: 'fill' }, { fade: { from: 'tip', extent: 1.25 } }),
        ...paint('trees', 'pine', forest),
        ...paint('drifts', 'snow', snowdrift(0.8, 0.74, 0.86)),
        ...paint('snowfall', 'snow', thumbSnow),
      ],
    },
    {
      finger: 'index',
      layers: [...paint('base', 'dusk', { kind: 'fill' }), ...paint('flakes', 'snow', indexFlakes)],
    },
    {
      finger: 'middle',
      layers: [
        ...paint('base', 'ice', { kind: 'fill' }),
        ...paint('fade', 'dusk', { kind: 'fill' }, { fade: { from: 'tip', extent: 1.4 } }),
      ],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'pine', { kind: 'fill' }),
        ...paint('flakes', 'snow', largeFlake),
        ...paint('snowfall', 'snow', ringSnow),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'dusk', { kind: 'fill' }),
        ...paint('drifts', 'snow', snowdrift(0.74, 0.66, 0.84)),
        ...paint('snowfall', 'snow', pinkySnow),
      ],
    },
  ],
};
