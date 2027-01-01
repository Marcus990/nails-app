import { topCoat } from '@/domain/sharedSteps';
import type { Guide } from '@/domain/types';

import { dots } from '../builders/dots';
import { flowerField, leafBehind, type Bloom } from '../builders/flowers';
import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';

const PETALS = 8;

const upperBloom: Bloom = { center: { x: 0.34, y: 0.6 }, radius: 0.27 };
const lowerBloom: Bloom = { center: { x: 0.68, y: 0.8 }, radius: 0.22 };
const meadowBlooms: Bloom[] = [
  { center: { x: 0.42, y: 0.17 }, radius: 0.2 },
  { center: { x: 0.74, y: 0.37 }, radius: 0.2 },
  { center: { x: 0.28, y: 0.48 }, radius: 0.23 },
  { center: { x: 0.68, y: 0.66 }, radius: 0.23 },
  { center: { x: 0.32, y: 0.84 }, radius: 0.2 },
];
const largeBloom: Bloom = { center: { x: 0.5, y: 0.5 }, radius: 0.41 };
const pinkyBloom: Bloom = { center: { x: 0.5, y: 0.76 }, radius: 0.22 };

const thumbField = flowerField([upperBloom, lowerBloom], PETALS);
const meadow = flowerField(meadowBlooms, PETALS);
const largeDaisy = flowerField([largeBloom], PETALS);
const pinkyDaisy = flowerField([pinkyBloom], PETALS);

/** Loose petals drifting in the open space above the thumb's daisies. */
const thumbBuds = dots(
  [
    { x: 0.66, y: 0.42 },
    { x: 0.42, y: 0.28 },
    { x: 0.6, y: 0.16 },
  ],
  0.04,
);

export const daisyMeadow: Guide = {
  id: 'daisy-meadow',
  title: 'Daisy Meadow',
  source: 'catalogue',
  theme: 'nature',
  difficulty: 'easy',
  minutes: 55,
  shape: 'round',
  length: 'medium',
  swatches: [
    { id: 'sage', name: 'Soft sage', hex: '#A9C29A' },
    { id: 'petal', name: 'Petal white', hex: '#FFFDF6' },
    { id: 'pollen', name: 'Egg-yolk yellow', hex: '#F2B632' },
    { id: 'leaf', name: 'Meadow green', hex: '#557F4E' },
  ],
  steps: [
    baseCoats(
      'Paint four nails {sage} and the middle nail {pollen}. Use two thin coats and let each one set before the next.',
    ),
    {
      id: 'leaves',
      title: 'Tuck in the leaves',
      instruction:
        'On the thumb, ring and pinky nails, paint short leaves in {leaf} where the daisies will sit. Press the brush down, then lift as you pull to a point.',
      tip: 'The petals will cover the leaf bases, so only the points need to be neat.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'petals',
      title: 'Paint the petals',
      instruction:
        'Mark the middle of each daisy, then pull eight short petals in towards it with {petal}. Paint them like a compass first, top, bottom and sides, then fill the four gaps.',
      tip: 'Load the brush well and rinse it after every flower so the petals stay plump.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'centers',
      title: 'Dot the centres',
      instruction:
        'Press one {pollen} dot into the middle of each daisy, or a {leaf} one on the {pollen} nail. Add three tiny {petal} dots above the daisies on the thumb.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    topCoat(
      'Apply a thin glossy top coat with light strokes and seal the free edge of every nail.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...paint('base', 'sage', { kind: 'fill' }),
        ...paint('leaves', 'leaf', [
          leafBehind(upperBloom, 35),
          leafBehind(upperBloom, 80),
          leafBehind(lowerBloom, -100),
        ]),
        ...paint('petals', 'petal', thumbField.petals),
        ...paint('centers', 'pollen', thumbField.centers),
        ...paint('centers', 'petal', thumbBuds),
      ],
    },
    { finger: 'index', layers: paint('base', 'sage', { kind: 'fill' }) },
    {
      finger: 'middle',
      layers: [
        ...paint('base', 'pollen', { kind: 'fill' }),
        ...paint('petals', 'petal', largeDaisy.petals),
        ...paint('centers', 'leaf', largeDaisy.centers),
      ],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'sage', { kind: 'fill' }),
        ...paint(
          'leaves',
          'leaf',
          meadowBlooms.map((bloom, index) => leafBehind(bloom, index % 2 === 0 ? 110 : -110)),
        ),
        ...paint('petals', 'petal', meadow.petals),
        ...paint('centers', 'pollen', meadow.centers),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'sage', { kind: 'fill' }),
        ...paint('leaves', 'leaf', [leafBehind(pinkyBloom, 45), leafBehind(pinkyBloom, -45)]),
        ...paint('petals', 'petal', pinkyDaisy.petals),
        ...paint('centers', 'pollen', pinkyDaisy.centers),
      ],
    },
  ],
};
