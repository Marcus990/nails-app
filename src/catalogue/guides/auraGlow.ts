import { topCoat } from '@/domain/sharedSteps';
import type { Fade, Guide, Mark, NailArt } from '@/domain/types';

import { paint } from '../builders/layers';
import { baseCoats } from '../builders/steps';

const fill: Mark = { kind: 'fill' };
const glow = (extent: number): { fade: Fade } => ({ fade: { from: 'center', extent } });
const halo = glow(0.72);
const core = glow(0.44);

const auraNail = (
  finger: NailArt['finger'],
  base: string,
  haloSwatch: string,
  coreSwatch: string,
): NailArt => ({
  finger,
  layers: [
    ...paint('base', base, fill),
    ...paint('halo', haloSwatch, fill, halo),
    ...paint('core', coreSwatch, fill, core),
  ],
});

const thumb = auraNail('thumb', 'lilac', 'pink', 'butter');
const ring = auraNail('ring', 'pink', 'peach', 'butter');

export const auraGlow: Guide = {
  id: 'aura-glow',
  title: 'Aura Glow',
  source: 'catalogue',
  theme: 'retro',
  difficulty: 'easy',
  minutes: 45,
  shape: 'almond',
  length: 'medium',
  swatches: [
    { id: 'lilac', name: 'Lilac haze', hex: '#B7A2EA' },
    { id: 'pink', name: 'Hot pink', hex: '#FF6FA5' },
    { id: 'peach', name: 'Peach', hex: '#FFAE78' },
    { id: 'butter', name: 'Butter yellow', hex: '#FFECA6' },
    { id: 'white', name: 'Soft white', hex: '#FFFFFF' },
  ],
  steps: [
    baseCoats(
      'Paint the thumb and middle nails {lilac}, the index {peach}, the ring nail {pink} and the pinky {butter}. Use two thin coats and let each one set completely.',
    ),
    {
      id: 'halo',
      title: 'Sponge the outer glow',
      instruction:
        'Dab {peach} onto a small sponge for the ring nail, and {pink} for the other four, and blot it on paper. Tap over the centre of the nail, using less pressure as you move outwards.',
      tip: 'Hard edge? Tap around it with a clean corner of the sponge while it is still wet.',
      tools: ['sponge'],
      needsSetting: true,
    },
    {
      id: 'core',
      title: 'Brighten the centre',
      instruction:
        'With a clean piece of sponge, tap {peach} onto the very middle of the middle and pinky nails, and {butter} onto the other three. Build it up in two or three sheer layers, and keep a ring of the outer glow showing.',
      tools: ['sponge'],
      needsSetting: true,
    },
    {
      id: 'sparkle',
      title: 'Add the sparkles',
      instruction:
        'On the thumb and ring nails, paint a {white} four-pointed star over the glow. Pull each point out from the middle and lift the brush as you go so it ends thin.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    topCoat(
      'Apply a glossy top coat to smooth the sponge texture and blur the glow. If the nail still feels bumpy once set, add a second thin coat.',
    ),
  ],
  nails: [
    {
      ...thumb,
      layers: [
        ...thumb.layers,
        ...paint('sparkle', 'white', {
          kind: 'star',
          center: { x: 0.5, y: 0.5 },
          radius: 0.32,
          points: 4,
        }),
      ],
    },
    auraNail('index', 'peach', 'pink', 'butter'),
    auraNail('middle', 'lilac', 'pink', 'peach'),
    {
      ...ring,
      layers: [
        ...ring.layers,
        ...paint('sparkle', 'white', [
          { kind: 'star', center: { x: 0.5, y: 0.47 }, radius: 0.36, points: 4 },
          { kind: 'star', center: { x: 0.74, y: 0.32 }, radius: 0.16, points: 4 },
          { kind: 'star', center: { x: 0.27, y: 0.64 }, radius: 0.14, points: 4 },
        ]),
      ],
    },
    auraNail('pinky', 'butter', 'pink', 'peach'),
  ],
};
