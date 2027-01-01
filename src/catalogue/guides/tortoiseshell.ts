import { topCoat } from '@/domain/sharedSteps';
import type { Guide, Mark } from '@/domain/types';

import { paint } from '../builders/layers';
import { patch } from '../builders/patches';
import { baseCoats } from '../builders/steps';
import { line } from '../builders/strokes';

/** Patch outlines. Real shell runs in slanted smears with a few rounder pools between them. */
const SMEAR = [0.95, 1.45, 1.2, 0.75, 0.6, 0.8, 1.35, 1.15, 0.7, 0.6];
const DRIFT = [1.25, 0.8, 0.65, 0.8, 1.3, 1.15, 0.75, 0.6, 0.85, 1.45];
const POOL = [0.9, 1.05, 1.2, 1, 0.85, 1, 1.1, 0.8, 0.95, 1.1];

type Shell = { amber: Mark[]; espresso: Mark[] };

/** Dark patches overlap the edges of the amber ones instead of sitting in their centres. */
const thumbShell: Shell = {
  amber: [
    patch({ x: 0.4, y: 0.14 }, 0.24, SMEAR),
    patch({ x: 0.82, y: 0.3 }, 0.26, SMEAR),
    patch({ x: 0.26, y: 0.44 }, 0.28, SMEAR),
    patch({ x: 0.7, y: 0.6 }, 0.26, POOL),
    patch({ x: 0.2, y: 0.78 }, 0.24, SMEAR),
    patch({ x: 0.68, y: 0.88 }, 0.26, DRIFT),
  ],
  espresso: [
    patch({ x: 0.5, y: 0.11 }, 0.13, POOL),
    patch({ x: 0.88, y: 0.35 }, 0.17, SMEAR),
    patch({ x: 0.17, y: 0.48 }, 0.19, SMEAR),
    patch({ x: 0.42, y: 0.35 }, 0.09, SMEAR),
    patch({ x: 0.76, y: 0.64 }, 0.18, DRIFT),
    patch({ x: 0.13, y: 0.8 }, 0.13, POOL),
    patch({ x: 0.52, y: 0.92 }, 0.14, SMEAR),
  ],
};
const middleShell: Shell = {
  amber: [
    patch({ x: 0.6, y: 0.12 }, 0.22, DRIFT),
    patch({ x: 0.22, y: 0.32 }, 0.28, SMEAR),
    patch({ x: 0.72, y: 0.42 }, 0.25, SMEAR),
    patch({ x: 0.32, y: 0.62 }, 0.26, POOL),
    patch({ x: 0.84, y: 0.7 }, 0.24, SMEAR),
    patch({ x: 0.4, y: 0.89 }, 0.26, SMEAR),
  ],
  espresso: [
    patch({ x: 0.55, y: 0.16 }, 0.13, SMEAR),
    patch({ x: 0.16, y: 0.36 }, 0.17, SMEAR),
    patch({ x: 0.8, y: 0.38 }, 0.17, SMEAR),
    patch({ x: 0.24, y: 0.65 }, 0.17, POOL),
    patch({ x: 0.5, y: 0.57 }, 0.08, SMEAR),
    patch({ x: 0.88, y: 0.74 }, 0.16, SMEAR),
    patch({ x: 0.46, y: 0.88 }, 0.15, SMEAR),
  ],
};
/** Only the tip half of the ring nail is shell. The last patches stop where the gold line runs. */
const ringShell: Shell = {
  amber: [
    patch({ x: 0.5, y: 0.12 }, 0.2, SMEAR),
    patch({ x: 0.26, y: 0.33 }, 0.23, SMEAR),
    patch({ x: 0.76, y: 0.35 }, 0.23, POOL),
  ],
  espresso: [
    patch({ x: 0.56, y: 0.14 }, 0.12, SMEAR),
    patch({ x: 0.2, y: 0.36 }, 0.15, SMEAR),
    patch({ x: 0.82, y: 0.36 }, 0.15, SMEAR),
    patch({ x: 0.52, y: 0.42 }, 0.07, SMEAR),
  ],
};

const paintShell = ({ amber, espresso }: Shell) => [
  ...paint('amber', 'amber', amber, { opacity: 0.7 }),
  ...paint('espresso', 'espresso', espresso, { opacity: 0.85 }),
];

const RING_LINE_Y = 0.52;

export const tortoiseshell: Guide = {
  id: 'tortoiseshell',
  title: 'Tortoiseshell',
  source: 'catalogue',
  theme: 'nature',
  difficulty: 'advanced',
  minutes: 90,
  shape: 'almond',
  length: 'medium',
  swatches: [
    { id: 'honey', name: 'Honey', hex: '#E0A04A' },
    { id: 'amber', name: 'Burnt amber', hex: '#9A4F1C' },
    { id: 'espresso', name: 'Espresso', hex: '#2E1810' },
    { id: 'nude', name: 'Warm nude', hex: '#EBCDB4' },
    { id: 'gold', name: 'Fine gold', hex: '#D9B15A' },
  ],
  steps: [
    baseCoats(
      'Paint the thumb and middle nails {honey}, the index and ring nails {nude} and the pinky {espresso}. Use two thin coats and let each one set.',
      'A sheer {honey} made with clear polish or clear gel looks closest to real shell.',
    ),
    {
      id: 'half',
      title: 'Block in the {honey} half',
      instruction:
        'On the ring nail, paint {honey} from the middle of the nail up to the tip. Aim for a straight lower edge, but do not worry if it wobbles because {gold} will cover it.',
      tools: ['polish-brush'],
      needsSetting: true,
    },
    {
      id: 'amber',
      title: 'Float on {amber} patches',
      instruction:
        'Thin the {amber} with matching clear polish or clear gel. Dab on uneven patches over the {honey}, leaving gaps between them, and let some reach the side edges.',
      tip: 'Turn the brush as you dab. Patches of different sizes look more natural than round spots.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'espresso',
      title: 'Drop in the {espresso} spots',
      instruction:
        'Dab a smaller {espresso} patch over the edge of each {amber} one, not in its centre. Soften the edges with a clean brush and a little clear, then stop while plenty of {honey} still shows.',
      tools: ['detail-brush'],
      needsSetting: true,
    },
    {
      id: 'gold',
      title: 'Add the {gold} lines',
      instruction:
        'Lay striping tape on either side of each line: across the index and ring nails, and down the centre of the pinky. Paint a thin layer of {gold} between the strips and lift the tape while it is wet, one nail at a time. With gel, cure only after the tape is off.',
      tip: 'Press the tape edges down firmly over a fully set nail, or the {gold} will creep underneath.',
      tools: ['striping-tape'],
      needsSetting: true,
    },
    topCoat(
      'Apply two thin coats of glossy top coat, letting the first one set. The extra gloss adds the depth that makes shell look real.',
    ),
  ],
  nails: [
    {
      finger: 'thumb',
      layers: [...paint('base', 'honey', { kind: 'fill' }), ...paintShell(thumbShell)],
    },
    {
      finger: 'index',
      layers: [
        ...paint('base', 'nude', { kind: 'fill' }),
        ...paint('gold', 'gold', line({ x: 0, y: 0.7 }, { x: 1, y: 0.7 }, 0.06)),
      ],
    },
    {
      finger: 'middle',
      layers: [...paint('base', 'honey', { kind: 'fill' }), ...paintShell(middleShell)],
    },
    {
      finger: 'ring',
      layers: [
        ...paint('base', 'nude', { kind: 'fill' }),
        ...paint('half', 'honey', {
          kind: 'contour',
          loops: [
            [
              { x: 0, y: 0 },
              { x: 1, y: 0 },
              { x: 1, y: RING_LINE_Y },
              { x: 0, y: RING_LINE_Y },
            ],
          ],
        }),
        ...paintShell(ringShell),
        ...paint('gold', 'gold', line({ x: 0, y: RING_LINE_Y }, { x: 1, y: RING_LINE_Y }, 0.07)),
      ],
    },
    {
      finger: 'pinky',
      layers: [
        ...paint('base', 'espresso', { kind: 'fill' }),
        ...paint('gold', 'gold', line({ x: 0.5, y: 0 }, { x: 0.5, y: 1 }, 0.06)),
      ],
    },
  ],
};
