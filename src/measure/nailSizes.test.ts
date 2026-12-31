import { FINGERS } from '@/domain/types';

import {
  NAIL_SIZE_PRESETS,
  NAIL_WIDTH_LIMITS_MM,
  matchPreset,
  nailSizeInPoints,
  nailSizePresets,
  validateNailSizes,
} from './index';

describe('nail size presets', () => {
  it('are valid and grow with each size', () => {
    NAIL_SIZE_PRESETS.forEach((preset, index) => {
      expect(validateNailSizes(nailSizePresets[preset])).toEqual({});
      const smaller = NAIL_SIZE_PRESETS[index - 1];
      if (!smaller) return;
      FINGERS.forEach((finger) =>
        expect(nailSizePresets[preset][finger]).toBeGreaterThan(nailSizePresets[smaller][finger]),
      );
    });
  });

  it('are recognised from their widths', () => {
    NAIL_SIZE_PRESETS.forEach((preset) =>
      expect(matchPreset({ ...nailSizePresets[preset] })).toBe(preset),
    );
  });

  it('do not match when one finger differs', () => {
    expect(matchPreset({ ...nailSizePresets.M, ring: 12.5 })).toBeUndefined();
  });
});

describe('validateNailSizes', () => {
  it('accepts widths at the limits', () => {
    const { min, max } = NAIL_WIDTH_LIMITS_MM;
    expect(validateNailSizes({ ...nailSizePresets.M, pinky: min, thumb: max })).toEqual({});
  });

  it('reports each finger that is out of range', () => {
    const { min, max } = NAIL_WIDTH_LIMITS_MM;
    expect(
      validateNailSizes({
        ...nailSizePresets.M,
        thumb: max + 0.5,
        pinky: min - 0.5,
        ring: Number.NaN,
      }),
    ).toEqual({ thumb: 'too-large', pinky: 'too-small', ring: 'invalid' });
  });
});

describe('nailSizeInPoints', () => {
  it('scales the width and keeps the proportions', () => {
    expect(nailSizeInPoints({ widthMm: 12, aspect: 1.5, pointsPerMm: 6 })).toEqual({
      width: 72,
      height: 108,
    });
  });
});
