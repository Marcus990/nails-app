import { renderHook } from '@testing-library/react-native';
import { useFonts } from 'expo-font';

import { fontFamilies, fontFiles, typography, useAppFonts } from '.';

describe('useAppFonts', () => {
  it.each([
    ['waits while the fonts load', [false, null], false],
    ['is ready when they are loaded', [true, null], true],
    ['is ready without them when they fail', [false, new Error('broken file')], true],
  ] as const)('%s', async (_, [loaded, error], expected) => {
    jest.mocked(useFonts).mockReturnValueOnce([loaded, error]);
    const { result } = await renderHook(() => useAppFonts());
    expect(result.current).toBe(expected);
    expect(useFonts).toHaveBeenCalledWith(fontFiles);
  });
});

it('sets all text in fonts that are loaded, without thickening them', () => {
  expect(Object.keys(fontFiles)).toEqual(expect.arrayContaining(Object.values(fontFamilies)));
  Object.values(typography).forEach((style) => expect(style).not.toHaveProperty('fontWeight'));
});
