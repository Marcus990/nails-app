import { renderHook } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import { darkColors, lightColors, useTheme } from '.';

describe('useTheme', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['light', lightColors],
    ['dark', darkColors],
    [null, lightColors],
  ] as const)('returns the tokens for a %s system appearance', async (scheme, expected) => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(scheme);
    const { result } = await renderHook(() => useTheme());
    expect(result.current).toBe(expected);
  });
});
