import { NAIL_ASPECT, type Finger, type Point } from '@/domain/types';
import type { NailFrame, PixelImage } from '../types';

type Rgb = [number, number, number];

/** Paints a shape in one colour. `covers` takes nail space with y scaled to nail widths. */
export type Paint = { hex: string; covers: (x: number, y: number) => boolean };

export type FakeNail = {
  finger?: Finger;
  base: string;
  paints?: Paint[];
  /** Multiplies the light at a nail-space point, to imitate shading. */
  light?: (point: Point) => number;
  /** Strength of a white reflection at a point, 0-1. */
  glare?: (point: Point) => number;
  rotation?: number;
};

export type FakePhoto = { image: PixelImage; frames: NailFrame[] };

export const ASPECT = NAIL_ASPECT.medium;
const SKIN = '#D9A58B';

export const dots = (hex: string, centers: Point[], radius: number): Paint => ({
  hex,
  covers: (x, y) => centers.some((c) => Math.hypot(x - c.x, y - c.y * ASPECT) <= radius),
});

/** A smile line, `depth` nail widths deep in the middle. */
export const frenchTip = (hex: string, depth: number): Paint => ({
  hex,
  covers: (x, y) => y <= depth + 0.6 * (x - 0.5) ** 2,
});

export const horizontalStripe = (hex: string, y: number, width: number): Paint => ({
  hex,
  covers: (_x, py) => Math.abs(py - y * ASPECT) <= width / 2,
});

/** Mulberry32: a small seeded generator, so that noisy tests repeat exactly. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function blur(image: PixelImage, radius: number): PixelImage {
  const pass = (source: Uint8Array, stepX: number, stepY: number) => {
    const target = new Uint8Array(source.length).fill(255);
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        for (let channel = 0; channel < 3; channel++) {
          let sum = 0;
          for (let offset = -radius; offset <= radius; offset++) {
            const px = Math.min(image.width - 1, Math.max(0, x + offset * stepX));
            const py = Math.min(image.height - 1, Math.max(0, y + offset * stepY));
            sum += source[(py * image.width + px) * 4 + channel] ?? 0;
          }
          target[(y * image.width + x) * 4 + channel] = Math.round(sum / (2 * radius + 1));
        }
      }
    }
    return target;
  };
  return { ...image, data: pass(pass(image.data, 1, 0), 0, 1) };
}

export type PhotoOptions = {
  /** Largest random change per channel, 0-255. */
  noise?: number;
  /** Box blur radius in pixels. */
  blurRadius?: number;
  /** Nail width in pixels. */
  nailWidth?: number;
};

const FINGER_ORDER: Finger[] = ['thumb', 'index', 'middle', 'ring', 'pinky'];

/** Draws painted nails side by side on skin, and returns the frames that match them. */
export function paintNails(nails: FakeNail[], options: PhotoOptions = {}): FakePhoto {
  const { noise = 0, blurRadius = 0, nailWidth = 160 } = options;
  const cell = Math.ceil(nailWidth * ASPECT * 1.3);
  const width = cell * nails.length;
  const height = cell;
  const data = new Uint8Array(width * height * 4).fill(255);
  const random = createRandom(7);

  nails.forEach((nail, index) => {
    const base = toRgb(nail.base);
    const paints = (nail.paints ?? []).map((paint) => ({ ...paint, rgb: toRgb(paint.hex) }));
    const cos = Math.cos(nail.rotation ?? 0);
    const sin = Math.sin(nail.rotation ?? 0);
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < cell; column++) {
        const dx = (column + 0.5 - cell / 2) / nailWidth;
        const dy = (row + 0.5 - cell / 2) / nailWidth;
        const x = dx * cos + dy * sin + 0.5;
        const y = -dx * sin + dy * cos + ASPECT / 2;
        const onNail = x >= 0 && x <= 1 && y >= 0 && y <= ASPECT;
        const color = onNail
          ? (paints.findLast((paint) => paint.covers(x, y))?.rgb ?? base)
          : toRgb(SKIN);
        const point = { x, y: y / ASPECT };
        const light = onNail ? (nail.light?.(point) ?? 1) : 1;
        const glare = onNail ? (nail.glare?.(point) ?? 0) : 0;
        const pixel = (row * width + index * cell + column) * 4;
        color.forEach((channel, offset) => {
          const lit = channel * light;
          const value = lit + (255 - lit) * glare + (random() - 0.5) * 2 * noise;
          data[pixel + offset] = Math.min(255, Math.max(0, Math.round(value)));
        });
      }
    }
  });

  const image = { width, height, data };
  return {
    image: blurRadius > 0 ? blur(image, blurRadius) : image,
    frames: nails.map((nail, index) => ({
      id: `frame-${index}`,
      finger: nail.finger ?? FINGER_ORDER[index] ?? 'thumb',
      center: { x: (index + 0.5) / nails.length, y: 0.5 },
      width: nailWidth / width,
      aspect: ASPECT,
      rotation: nail.rotation ?? 0,
    })),
  };
}
