import { loadData, Skia, type SkTypefaceFontProvider } from '@shopify/react-native-skia';

/** The fonts ship with the app, so the picture looks the same on every phone and in tests. */
export const SHARE_FONT_FAMILY = 'Figtree';
const FONT_FILES: readonly number[] = [
  require('../../../../assets/fonts/Figtree-SemiBold.ttf'),
  require('../../../../assets/fonts/Figtree-ExtraBold.ttf'),
];

async function loadFonts(): Promise<SkTypefaceFontProvider> {
  const typefaces = await Promise.all(
    FONT_FILES.map((file) =>
      loadData(file, (data) => Skia.Typeface.MakeFreeTypeFaceFromData(data)),
    ),
  );
  const fonts = Skia.TypefaceFontProvider.Make();
  typefaces.forEach((typeface) => {
    if (!typeface) throw new Error('Could not load the fonts of the picture');
    fonts.registerFont(typeface, SHARE_FONT_FAMILY);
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
