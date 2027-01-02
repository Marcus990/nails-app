import { Gloock_400Regular } from '@expo-google-fonts/gloock/400Regular';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';

/**
 * The files behind every name in `fontFamilies`. Each weight is a family of its own, so styles
 * must not set `fontWeight`: the phone would thicken a letter shape that already has its weight.
 */
export const fontFiles = {
  Gloock_400Regular,
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
};

type FontFamily = keyof typeof fontFiles;

export const fontFamilies = {
  /** For titles and names of designs. Too fine for small text. */
  display: 'Gloock_400Regular',
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  strong: 'InstrumentSans_600SemiBold',
} as const satisfies Record<string, FontFamily>;
