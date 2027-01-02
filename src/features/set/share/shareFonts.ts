import { loadData, Skia, type SkTypefaceFontProvider } from '@shopify/react-native-skia';

import { fontFamilies, fontFiles } from '@/theme';

/** The fonts of the app. Skia has to load them itself, as it cannot use those of the screens. */
export const SHARE_FONTS = [fontFamilies.display, fontFamilies.strong] as const;
export type ShareFont = (typeof SHARE_FONTS)[number];

async function loadFonts(): Promise<SkTypefaceFontProvider> {
  const typefaces = await Promise.all(
    SHARE_FONTS.map(async (name) => ({
      name,
      typeface: await loadData(fontFiles[name], (data) =>
        Skia.Typeface.MakeFreeTypeFaceFromData(data),
      ),
    })),
  );
  const fonts = Skia.TypefaceFontProvider.Make();
  typefaces.forEach(({ name, typeface }) => {
    if (!typeface) throw new Error('Could not load the fonts of the picture');
    fonts.registerFont(typeface, name);
  });
  return fonts;
}

let loading: Promise<SkTypefaceFontProvider> | undefined;

/** Loads the fonts once. After a failure the next call tries again. */
export function loadShareFonts(): Promise<SkTypefaceFontProvider> {
  loading ??= loadFonts().catch((reason: unknown) => {
    loading = undefined;
    throw reason;
  });
  return loading;
}
