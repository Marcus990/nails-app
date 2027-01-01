import { topCoat } from '@/domain/sharedSteps';
import type { Guide } from '@/domain/types';

import { dots } from '../builders/dots';
import { paint } from '../builders/layers';
import { anglesAround } from '../builders/nailSpace';
import { baseCoats } from '../builders/steps';
import { hangingSpider, spiderWeb } from '../builders/web';

/** Hangs from the left side of the cuticle and opens towards the tip. */
const cornerWeb = spiderWeb({
  anchor: { x: 0.05, y: 0.95 },
  angles: [4, 21, 39, 58, 80],
  reach: 1.15,
  rings: [0.3, 0.52, 0.76],
  width: 0.026,
});
const fullWeb = spiderWeb({
  anchor: { x: 0.5, y: 0.46 },
  angles: anglesAround(10),
  reach: 0.95,
  rings: [0.22, 0.45, 0.7, 0.93],
  width: 0.026,
  closed: true,
});
const tipDew = dots([{ x: 0.5, y: 0.6 }], 0.045);

const spider = hangingSpider({ x: 0.5, y: 0.98 }, { x: 0.5, y: 0.5 }, 0.3);

export const midnightWeb: Guide = {
  id: 'midnight-web',
  title: 'Midnight Web',
  source: 'catalogue',
  theme: 'dark',
  difficulty: 'advanced',
  minutes: 95,
  shape: 'coffin',
  length: 'medium',
  swatches: [
    { id: 'midnight', name: 'Midnight', hex: '#15141F' },
    { id: 'plum', name: 'Black plum', hex: '#55203F' },
    { id: 'mist', name: 'Grey mist', hex: '#D9CFD3' },
    { id: 'silver', name: 'Moon silver', hex: '#D5DAE3' },
  ],
  steps: [
    baseCoats(
      'Paint the thumb and middle nails {midnight}, the index and pinky nails {plum} and the ring nail {mist}. Use two thin coats and let each one set, because dark gel can stay soft under a thick coat.',
    ),
    {
      id: 'tips',
      title: 'Add the pointed tips',
      instruction:
        'On the index and pinky nails, draw a {midnight} V from each side to the centre, then fill it up to the tip. Check that both sides start at the same height.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'spokes',
      title: 'Draw the web spokes',
      instruction:
        'With {silver}, pull thin straight lines out from one point: the left cuticle corner on the thumb, and just above the centre on the middle nail. Lift the brush at the end of each line.',
      tip: 'On the full web, paint the upright line first, then divide the space evenly on each side.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'threads',
      title: 'Join the threads',
      instruction:
        'Link neighbouring spokes with short lines that curve in towards the starting point. Work from the middle outwards and leave wider gaps as you go.',
      tip: 'If a line turns thick, wipe the brush and reload with less product.',
      tools: ['liner-brush'],
      needsSetting: true,
    },
    {
      id: 'spider',
      title: 'Hang the spider',
      instruction:
        'On the ring nail, draw a {midnight} thread from the cuticle to the centre. Dot a large body and a small head on it, then flick four curved legs from each side.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'dew',
      title: 'Add {silver} dew',
      instruction:
        'Place one small {silver} dot just below the point of each V and one on the back of the spider. Keep the webs clear so their fine lines stay easy to read.',
      tools: ['dotting-tool'],
      needsSetting: true,
    },
    topCoat(
      'Apply a thin top coat, glossy for a wet look or matte for velvet. Glide lightly over the webs and seal the free edge.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [
        ...paint('base', 'midnight', { kind: 'fill' }),
        ...paint('spokes', 'silver', cornerWeb.spokes),
        ...paint('threads', 'silver', cornerWeb.threads),
      ],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'plum', { kind: 'fill' }),
        ...paint('tips', 'midnight', { kind: 'french', depth: 0.85, style: 'v' }),
        ...paint('dew', 'silver', tipDew),
      ],
    },
    {
      finger: 'middle',
      layers: [
        ...paint('base', 'midnight', { kind: 'fill' }),
        ...paint('spokes', 'silver', fullWeb.spokes),
        ...paint('threads', 'silver', fullWeb.threads),
      ],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'mist', { kind: 'fill' }),
        ...paint('spider', 'midnight', [spider.thread, ...spider.body, ...spider.legs]),
        ...paint('dew', 'silver', dots([{ x: 0.5, y: 0.5 }], 0.03)),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'plum', { kind: 'fill' }),
        ...paint('tips', 'midnight', { kind: 'french', depth: 0.85, style: 'v' }),
        ...paint('dew', 'silver', tipDew),
      ],
    },
  ],
};
