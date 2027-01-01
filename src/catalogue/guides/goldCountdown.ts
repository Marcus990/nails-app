import { topCoat } from '@/domain/sharedSteps';
import type { Guide, Point } from '@/domain/types';

import { clock, firework } from '../builders/celebration';
import { dots } from '../builders/dots';
import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';

const MINUTES_TO_MIDNIGHT = 5;
const face = clock({ x: 0.5, y: 0.52 }, 0.42, MINUTES_TO_MIDNIGHT);

const largeBurst = firework({ x: 0.46, y: 0.32 }, 0.36, 16, 0.03);
const smallBurst = firework({ x: 0.62, y: 0.72 }, 0.27, 12, 0.026);

/** Champagne bubbles: crowded and small at the cuticle, larger and sparser as they rise. */
const largeBubbles: Point[] = [
  { x: 0.56, y: 0.2 },
  { x: 0.36, y: 0.36 },
  { x: 0.66, y: 0.48 },
];
const mediumBubbles: Point[] = [
  { x: 0.34, y: 0.56 },
  { x: 0.6, y: 0.64 },
  { x: 0.42, y: 0.72 },
  { x: 0.76, y: 0.74 },
  { x: 0.22, y: 0.76 },
];
const smallBubbles: Point[] = [
  { x: 0.58, y: 0.8 },
  { x: 0.32, y: 0.84 },
  { x: 0.7, y: 0.86 },
  { x: 0.47, y: 0.88 },
  { x: 0.58, y: 0.94 },
  { x: 0.36, y: 0.93 },
];

export const goldCountdown: Guide = {
  id: 'gold-countdown',
  title: 'Gold Countdown',
  source: 'catalogue',
  theme: 'party',
  difficulty: 'advanced',
  minutes: 100,
  shape: 'squoval',
  length: 'medium',
  swatches: [
    { id: 'black', name: 'Midnight black', hex: '#15131A' },
    { id: 'gold', name: 'Party gold', hex: '#D6A744' },
    { id: 'champagne', name: 'Champagne', hex: '#F7E8CB' },
  ],
  steps: [
    baseCoats(
      'Paint the index, middle and ring nails {black}, the thumb {champagne} and the pinky {gold}. Use two thin coats and let each one set, because thick dark gel can stay soft underneath.',
    ),
    {
      id: 'glitter',
      title: 'Fade in the {gold}',
      instruction:
        'On the index nail, sponge {gold} onto the tip and tap downwards with less and less pressure. Stop around the middle so the cuticle end stays {black}.',
      tip: 'Build the {gold} in two light layers. One heavy layer leaves a hard edge.',
      tools: ['sponge'],
      needsSetting: true,
    },
    {
      id: 'dial',
      title: 'Paint the clock face',
      instruction:
        'On the middle nail, paint a large {gold} circle just below the centre. Let it set, then paint a slightly smaller {champagne} circle inside it to leave an even {gold} rim.',
      tip: 'Start with a dot in the middle and spiral outwards. It is easier than drawing the outline first.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'hands',
      title: 'Add the clock details',
      instruction:
        'With {black}, mark 12, 3, 6 and 9 first, then two short ticks between each. Draw the short hand almost at 12 and the long hand at 11, so the clock reads five to midnight.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'fireworks',
      title: 'Burst the fireworks',
      instruction:
        'On the ring nail, flick thin {gold} lines out from two points, leaving a small gap in the middle of each. Alternate long and short lines and lift the brush at the end of every flick.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'sparks',
      title: 'Add sparks and bubbles',
      instruction:
        'Dot {champagne} sparks beyond the long firework lines. On the thumb, dot {gold} bubbles that start small and close together at the cuticle, then grow larger and further apart.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    topCoat(
      'Apply a thin glossy top coat with light strokes and seal the free edge. Add a second thin coat if the dots or clock still feel raised.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...paint('base', 'champagne', { kind: 'fill' }),
        ...paint('sparks', 'gold', [
          dots(largeBubbles, 0.085),
          dots(mediumBubbles, 0.055),
          dots(smallBubbles, 0.034),
        ]),
      ],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'black', { kind: 'fill' }),
        ...paint('glitter', 'gold', { kind: 'fill' }, { fade: { from: 'tip', extent: 1.1 } }),
      ],
    },
    {
      finger: 'middle',
      layers: [
        ...paint('base', 'black', { kind: 'fill' }),
        ...paint('dial', 'gold', face.rim),
        ...paint('dial', 'champagne', face.face),
        ...paint('hands', 'black', [...face.ticks, ...face.hands]),
      ],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'black', { kind: 'fill' }),
        ...paint('fireworks', 'gold', [...largeBurst.rays, ...smallBurst.rays]),
        ...paint('sparks', 'champagne', [largeBurst.sparks, smallBurst.sparks]),
      ],
    },
    { finger: 'pinky', layers: paint('base', 'gold', { kind: 'fill' }) },
  ],
};
