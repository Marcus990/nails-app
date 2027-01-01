import { topCoat } from '@/domain/sharedSteps';
import type { Guide } from '@/domain/types';

import { staggeredDots } from '../builders/dots';
import { flowerField, leafBehind, leafFan, type Bloom } from '../builders/flowers';
import { strawberry } from '../builders/fruit';
import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';

const berries = [
  strawberry({ x: 0.36, y: 0.22 }, 0.4),
  strawberry({ x: 0.66, y: 0.48 }, 0.4),
  strawberry({ x: 0.34, y: 0.75 }, 0.4),
];
const featureBlooms: Bloom[] = [
  { center: { x: 0.36, y: 0.3 }, radius: 0.24 },
  { center: { x: 0.66, y: 0.56 }, radius: 0.24 },
  { center: { x: 0.32, y: 0.8 }, radius: 0.2 },
];
const featureField = flowerField(featureBlooms, 5);
const thumbBloom: Bloom = { center: { x: 0.5, y: 0.72 }, radius: 0.27 };
const thumbField = flowerField([thumbBloom], 5);

/** The whole nail becomes one strawberry: seeds towards the tip, leaves at the cuticle. */
const nailSeeds = staggeredDots({ columns: 3, rows: 7, radius: 0.036, from: 0.14, to: 0.68 });
const nailCap = leafFan({ x: 0.5, y: 0.99 }, 0.52, 5, 150);

export const strawberryFields: Guide = {
  id: 'strawberry-fields',
  title: 'Strawberry Fields',
  source: 'catalogue',
  theme: 'sweet',
  difficulty: 'easy',
  minutes: 60,
  shape: 'round',
  length: 'medium',
  swatches: [
    { id: 'pink', name: 'Strawberry milk', hex: '#FAD0D5' },
    { id: 'red', name: 'Ripe red', hex: '#D9263C' },
    { id: 'leaf', name: 'Leaf green', hex: '#4F8A45' },
    { id: 'cream', name: 'Blossom cream', hex: '#FFF8E7' },
    { id: 'yellow', name: 'Pollen yellow', hex: '#F5C243' },
  ],
  steps: [
    baseCoats(
      'Paint the index and pinky nails {red} and the other three {pink}. Use two thin coats and let each one set before the next.',
    ),
    {
      id: 'berries',
      title: 'Paint small strawberries',
      instruction:
        'On the middle nail, paint three small {red} strawberries. Place two dots side by side, then draw them together into a soft point towards the tip.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'leaves',
      title: 'Add the leaves',
      instruction:
        'Fan five leaves in {leaf} up from the cuticle on the index and pinky, and at the cuticle end of each small strawberry. Add two leaves around each blossom on the thumb and ring nails.',
      tip: 'Press the brush down for the wide part of the leaf, then lift as you pull to a point.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'blossoms',
      title: 'Paint the blossoms',
      instruction:
        'On the thumb and ring nails, press five {cream} dots in a circle for each flower. While they are wet, drag each one gently towards the middle.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    {
      id: 'seeds',
      title: 'Add seeds and centres',
      instruction:
        'Dot {cream} seeds in staggered rows on every strawberry, using the smallest tool. Finish each blossom with one {yellow} dot in the middle.',
      tip: 'Wipe the tool every few dots. Built-up polish makes the seeds grow.',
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
        ...paint('base', 'pink', { kind: 'fill' }),
        ...paint('leaves', 'leaf', [leafBehind(thumbBloom, 60), leafBehind(thumbBloom, -60)]),
        ...paint('blossoms', 'cream', thumbField.petals),
        ...paint('seeds', 'yellow', thumbField.centers),
      ],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'red', { kind: 'fill' }),
        ...paint('leaves', 'leaf', nailCap),
        ...paint('seeds', 'cream', nailSeeds),
      ],
    },
    {
      finger: 'middle',
      layers: [
        ...paint('base', 'pink', { kind: 'fill' }),
        ...paint(
          'berries',
          'red',
          berries.map(({ body }) => body),
        ),
        ...paint(
          'leaves',
          'leaf',
          berries.flatMap(({ cap }) => cap),
        ),
        ...paint(
          'seeds',
          'cream',
          berries.map(({ seeds }) => seeds),
        ),
      ],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'pink', { kind: 'fill' }),
        ...paint(
          'leaves',
          'leaf',
          featureBlooms.flatMap((bloom, index) =>
            (index % 2 === 0 ? [36, 108] : [-36, -108]).map((angle) => leafBehind(bloom, angle)),
          ),
        ),
        ...paint('blossoms', 'cream', featureField.petals),
        ...paint('seeds', 'yellow', featureField.centers),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'red', { kind: 'fill' }),
        ...paint('leaves', 'leaf', nailCap),
        ...paint('seeds', 'cream', nailSeeds),
      ],
    },
  ],
};
