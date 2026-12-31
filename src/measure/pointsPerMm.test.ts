import * as Device from 'expo-device';
import { Dimensions } from 'react-native';

import { POINTS_PER_MM_LIMITS, getDeviceScreen, pointsPerMm } from './index';
import { IPHONE_SCREENS } from './iphoneScreens';

jest.mock('expo-device', () => ({ modelId: 'iPhone17,1' }));

const MM_PER_INCH = 25.4;

describe('pointsPerMm', () => {
  it.each([
    ['a 460 ppi phone', 'iPhone17,1', 460 / 3],
    ['a 458 ppi phone', 'iPhone10,3', 458 / 3],
    ['a 326 ppi phone', 'iPhone14,6', 326 / 2],
    ['a mini, which scales its picture down', 'iPhone14,4', (375 / 1080) * 476],
  ])('knows the scale of %s', (_name, modelId, pointsPerInch) => {
    const scale = pointsPerMm({ modelId });
    expect(scale.source).toBe('known');
    expect(scale.pointsPerMm).toBeCloseTo(pointsPerInch / MM_PER_INCH, 5);
  });

  it('has a plausible scale for every phone in the table', () => {
    Object.keys(IPHONE_SCREENS).forEach((modelId) => {
      const scale = pointsPerMm({ modelId });
      expect(scale.source).toBe('known');
      expect(scale.pointsPerMm).toBeGreaterThan(6);
      expect(scale.pointsPerMm).toBeLessThan(6.6);
    });
  });

  it.each([undefined, null, '', 'iPhone99,1', 'arm64', 'toString'])(
    'estimates the scale of an unknown model (%s)',
    (modelId) => {
      const scale = pointsPerMm({ modelId });
      expect(scale.source).toBe('estimated');
      expect(scale.pointsPerMm).toBeCloseTo(460 / 3 / MM_PER_INCH, 5);
    },
  );

  it('accounts for Display Zoom, which makes each point larger', () => {
    const standard = pointsPerMm({ modelId: 'iPhone17,3', screenWidthPoints: 393 });
    const zoomed = pointsPerMm({ modelId: 'iPhone17,3', screenWidthPoints: 320 });
    expect(zoomed.source).toBe('known');
    expect(zoomed.pointsPerMm).toBeCloseTo((standard.pointsPerMm * 320) / 393, 5);
  });

  it('falls back to an estimate when the reported screen width makes no sense', () => {
    expect(pointsPerMm({ modelId: 'iPhone17,3', screenWidthPoints: 0 }).source).toBe('estimated');
  });

  it('prefers a measured scale over the known one', () => {
    expect(pointsPerMm({ modelId: 'iPhone17,1', calibrated: 6.1 })).toEqual({
      pointsPerMm: 6.1,
      source: 'measured',
    });
  });

  it.each([0, -6, Number.NaN, Infinity, POINTS_PER_MM_LIMITS.max + 1])(
    'ignores an implausible measured scale (%s)',
    (calibrated) => {
      expect(pointsPerMm({ modelId: 'iPhone17,1', calibrated }).source).toBe('known');
    },
  );
});

describe('getDeviceScreen', () => {
  it('reports the model and the portrait width, even in landscape', () => {
    jest
      .spyOn(Dimensions, 'get')
      .mockReturnValue({ width: 874, height: 402, scale: 3, fontScale: 1 });
    expect(getDeviceScreen()).toEqual({ modelId: Device.modelId, screenWidthPoints: 402 });
  });
});
