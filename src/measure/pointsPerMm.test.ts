import { act, renderHook } from '@testing-library/react-native';
import * as Device from 'expo-device';
import { Dimensions } from 'react-native';

import {
  POINTS_PER_MM_LIMITS,
  calibrationStatus,
  getDeviceScreen,
  pointsPerMm,
  useDeviceScreen,
} from './index';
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

  describe('with a calibration', () => {
    const calibration = { pointsPerMm: 6.1, screenWidthPoints: 402 };

    it('prefers it over the known scale on the same screen', () => {
      const scale = pointsPerMm({ modelId: 'iPhone17,1', screenWidthPoints: 402, calibration });
      expect(scale).toEqual({ pointsPerMm: 6.1, source: 'measured' });
    });

    it('ignores it after Display Zoom changes', () => {
      const zoomed = { modelId: 'iPhone17,1', screenWidthPoints: 320 };
      expect(pointsPerMm({ ...zoomed, calibration })).toEqual(pointsPerMm(zoomed));
      expect(pointsPerMm(zoomed).source).toBe('known');
    });

    it('ignores it on the other screen of a folding phone, until folded back', () => {
      const outer = { modelId: 'iPhone19,4', screenWidthPoints: 466 };
      const inner = { modelId: 'iPhone19,4', screenWidthPoints: 626 };
      const madeOnOuter = { pointsPerMm: 6.05, screenWidthPoints: 466 };
      expect(pointsPerMm({ ...inner, calibration: madeOnOuter }).source).toBe('estimated');
      expect(pointsPerMm({ ...outer, calibration: madeOnOuter }).source).toBe('measured');
    });

    it('ignores it when the current screen width is not given', () => {
      expect(pointsPerMm({ modelId: 'iPhone17,1', calibration }).source).toBe('known');
    });

    it.each([0, -6, Number.NaN, Infinity, POINTS_PER_MM_LIMITS.max + 1])(
      'ignores an implausible scale (%s)',
      (value) => {
        const implausible = { pointsPerMm: value, screenWidthPoints: 402 };
        expect(
          pointsPerMm({
            modelId: 'iPhone17,1',
            screenWidthPoints: 402,
            calibration: implausible,
          }).source,
        ).toBe('known');
      },
    );
  });
});

describe('calibrationStatus', () => {
  const calibration = { pointsPerMm: 6.1, screenWidthPoints: 402 };

  it.each([
    ['measured', { modelId: 'iPhone17,1', screenWidthPoints: 402, calibration }],
    ['outdated', { modelId: 'iPhone17,1', screenWidthPoints: 320, calibration }],
    ['outdated', { modelId: 'iPhone99,1', screenWidthPoints: 626, calibration }],
    ['known', { modelId: 'iPhone17,1', screenWidthPoints: 402 }],
    ['estimated', { modelId: 'iPhone99,1', screenWidthPoints: 402 }],
  ])('is %s for %j', (status, input) => {
    expect(calibrationStatus(input)).toBe(status);
  });
});

describe('getDeviceScreen', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reports the model and the portrait width, even in landscape', () => {
    jest
      .spyOn(Dimensions, 'get')
      .mockReturnValue({ width: 874, height: 402, scale: 3, fontScale: 1 });
    expect(getDeviceScreen()).toEqual({ modelId: Device.modelId, screenWidthPoints: 402 });
  });
});

describe('useDeviceScreen', () => {
  afterEach(() => jest.restoreAllMocks());

  it('follows the phone to a screen of another width', async () => {
    const size = { height: 900, scale: 3, fontScale: 1 };
    const get = jest.spyOn(Dimensions, 'get').mockReturnValue({ ...size, width: 466 });
    const listen = jest.spyOn(Dimensions, 'addEventListener');
    const { result } = await renderHook(() => useDeviceScreen());
    expect(result.current).toEqual({ modelId: Device.modelId, screenWidthPoints: 466 });

    get.mockReturnValue({ ...size, width: 626 });
    await act(async () =>
      listen.mock.calls.forEach(([, onChange]) =>
        onChange({ window: Dimensions.get('window'), screen: Dimensions.get('screen') }),
      ),
    );
    expect(result.current.screenWidthPoints).toBe(626);
  });
});
