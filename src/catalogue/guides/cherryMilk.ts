import { topCoat } from '@/domain/sharedSteps';
import type { Guide } from '@/domain/types';

import { dots } from '../builders/dots';
import { cherryPair } from '../builders/fruit';
import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';

const scatteredCherries = [
  cherryPair({ x: 0.36, y: 0.24 }, 0.36),
  cherryPair({ x: 0.68, y: 0.48 }, 0.36),
  cherryPair({ x: 0.36, y: 0.79 }, 0.36),
];
const largeCherry = cherryPair({ x: 0.5, y: 0.5 }, 0.74);
const thumbCherry = cherryPair({ x: 0.5, y: 0.62 }, 0.56);

export const cherryMilk: Guide = {
  id: 'cherry-milk',
  title: 'Cherry Milk',
  source: 'catalogue',
  theme: 'sweet',
  difficulty: 'easy',
  minutes: 50,
  shape: 'round',
  length: 'medium',
  swatches: [
    { id: 'milk', name: 'Warm milk', hex: '#FFF3EC' },
    { id: 'cherry', name: 'Cherry red', hex: '#C3122F' },
    { id: 'stem', name: 'Stem green', hex: '#4C7A3D' },
    { id: 'shine', name: 'White', hex: '#FFFFFF' },
  ],
  steps: [
    baseCoats(
      'Paint the index nail {cherry} and the other four {milk}. Use two thin coats and let each one set before the next.',
      'Milky and pale shades streak easily. Two thin coats look smoother than one thick coat.',
    ),
    {
      id: 'tips',
      title: 'Add the {cherry} tips',
      instruction:
        'On the thumb and pinky, paint a curved {cherry} tip. Start at each side and sweep in to meet in the middle, then tidy the curve while it is wet with a clean, barely damp brush.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'cherries',
      title: 'Dot on the cherries',
      instruction:
        'On the thumb, middle and ring nails, press two {cherry} dots side by side for each cherry pair, with one slightly lower. Reload the tool for every dot so they stay round.',
      tip: 'Use your largest dotting tool on the ring nail. If a dot is too small, circle the tool outwards while it is wet.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    {
      id: 'stems',
      title: 'Draw stems and leaves',
      instruction:
        'Pull a thin curved {stem} line up from each cherry so both lines meet at one point. Add the leaf there by pressing the brush down, then lifting as you pull away.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'shine',
      title: 'Add the shine',
      instruction:
        'Place a tiny {shine} dot at the upper left of every cherry, then three {shine} dots in a line near the cuticle of the index nail. Keep the cherry highlights on the same side each time.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    topCoat(
      'Float a thin glossy top coat over every nail and seal the free edge. Use light strokes so the {cherry} does not drag into the {milk}.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...paint('base', 'milk', { kind: 'fill' }),
        ...paint('tips', 'cherry', { kind: 'french', depth: 0.28, style: 'smile' }),
        ...paint('cherries', 'cherry', thumbCherry.fruit),
        ...paint('stems', 'stem', [...thumbCherry.stems, thumbCherry.leaf]),
        ...paint('shine', 'shine', thumbCherry.shine),
      ],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'cherry', { kind: 'fill' }),
        ...paint(
          'shine',
          'shine',
          dots(
            [
              { x: 0.5, y: 0.74 },
              { x: 0.5, y: 0.81 },
              { x: 0.5, y: 0.88 },
            ],
            0.035,
          ),
        ),
      ],
    },
    {
      finger: 'middle',
      layers: [
        ...paint('base', 'milk', { kind: 'fill' }),
        ...paint(
          'cherries',
          'cherry',
          scatteredCherries.map(({ fruit }) => fruit),
        ),
        ...paint(
          'stems',
          'stem',
          scatteredCherries.flatMap(({ stems, leaf }) => [...stems, leaf]),
        ),
        ...paint(
          'shine',
          'shine',
          scatteredCherries.map(({ shine }) => shine),
        ),
      ],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'milk', { kind: 'fill' }),
        ...paint('cherries', 'cherry', largeCherry.fruit),
        ...paint('stems', 'stem', [...largeCherry.stems, largeCherry.leaf]),
        ...paint('shine', 'shine', largeCherry.shine),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'milk', { kind: 'fill' }),
        ...paint('tips', 'cherry', { kind: 'french', depth: 0.36, style: 'smile' }),
      ],
    },
  ],
};
