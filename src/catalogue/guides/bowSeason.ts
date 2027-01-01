import { topCoat } from '@/domain/sharedSteps';
import type { Guide, Point } from '@/domain/types';

import { knottedBow } from '../builders/bow';
import { dots, staggeredDots } from '../builders/dots';
import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';

const thumbBow = knottedBow({ x: 0.5, y: 0.46 }, 0.4);
const tipBow = knottedBow({ x: 0.5, y: 0.33 }, 0.28);
const smallBows = [0.24, 0.52, 0.8].map((y) => knottedBow({ x: 0.5, y }, 0.24));

const GIFT_RIBBON_Y = 0.42;
const giftBow = knottedBow({ x: 0.5, y: 0.45 }, 0.42);

/** Five pearls that follow the curve of the cuticle. */
const cuticlePearls: Point[] = [
  { x: 0.2, y: 0.84 },
  { x: 0.33, y: 0.9 },
  { x: 0.5, y: 0.925 },
  { x: 0.67, y: 0.9 },
  { x: 0.8, y: 0.84 },
];

export const bowSeason: Guide = {
  id: 'bow-season',
  title: 'Bow Season',
  source: 'catalogue',
  theme: 'sweet',
  difficulty: 'medium',
  minutes: 75,
  shape: 'almond',
  length: 'medium',
  swatches: [
    { id: 'blush', name: 'Ballet blush', hex: '#F8D9DC' },
    { id: 'cream', name: 'Whipped cream', hex: '#FFF9F2' },
    { id: 'ribbon', name: 'Ribbon rose', hex: '#DB5F83' },
    { id: 'knot', name: 'Deep rose', hex: '#9E2F51' },
  ],
  steps: [
    baseCoats(
      'Paint the thumb, index and pinky nails {blush}, the middle nail {cream} and the ring nail {ribbon}. Use two thin coats and let each one set.',
    ),
    {
      id: 'ribbons',
      title: 'Add the ribbon and tip',
      instruction:
        'Pull one straight {ribbon} line down the centre of the middle nail and a second across it, like a wrapped gift. On the index nail, paint a curved {cream} tip.',
      tip: 'Keep your eye on where the line should end, not on the brush, and pull in one slow stroke.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'bows',
      title: 'Paint the bows',
      instruction:
        'Paint the bows on the ring nail {cream} and the others {ribbon}. For each one, dot the centre first, then paint a rounded loop on each side and two short tails below. Outline the loops lightly, then fill them in.',
      tip: 'If one loop comes out larger, build up the smaller one to match instead of wiping both away.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'knots',
      title: 'Add the knots',
      instruction:
        'Press a small {knot} dot in the centre of every bow. Hold the tool upright and lift straight off for a round knot.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    {
      id: 'pearls',
      title: 'Dot on the pearls',
      instruction:
        'Place small {cream} dots along the cuticle curve on the thumb, and an even polka-dot pattern on the pinky. Leave a hair of space at the skin.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    topCoat(
      'Apply a thin glossy top coat with light strokes and seal the free edge. If the pearls still feel raised once set, add a second thin coat rather than one thick one.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...paint('base', 'blush', { kind: 'fill' }),
        ...paint('bows', 'ribbon', thumbBow.ribbon),
        ...paint('knots', 'knot', thumbBow.knot),
        ...paint('pearls', 'cream', dots(cuticlePearls, 0.04)),
      ],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'blush', { kind: 'fill' }),
        ...paint('ribbons', 'cream', { kind: 'french', depth: 0.5, style: 'smile' }),
        ...paint('bows', 'ribbon', tipBow.ribbon),
        ...paint('knots', 'knot', tipBow.knot),
      ],
    },
    {
      finger: 'middle',
      layers: [
        ...paint('base', 'cream', { kind: 'fill' }),
        ...paint('ribbons', 'ribbon', [
          { kind: 'bands', direction: 'vertical', count: 1, width: 0.12 },
          {
            kind: 'stroke',
            points: [
              { x: 0, y: GIFT_RIBBON_Y },
              { x: 1, y: GIFT_RIBBON_Y },
            ],
            width: 0.12,
          },
        ]),
        ...paint('bows', 'ribbon', giftBow.ribbon),
        ...paint('knots', 'knot', giftBow.knot),
      ],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'ribbon', { kind: 'fill' }),
        ...paint(
          'bows',
          'cream',
          smallBows.map(({ ribbon }) => ribbon),
        ),
        ...paint(
          'knots',
          'knot',
          smallBows.map(({ knot }) => knot),
        ),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'blush', { kind: 'fill' }),
        ...paint('pearls', 'cream', staggeredDots({ columns: 3, rows: 7, radius: 0.05 })),
      ],
    },
  ],
};
