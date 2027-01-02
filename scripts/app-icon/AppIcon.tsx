import { Fill, Group, Path } from '@shopify/react-native-skia';

import { nailOutlinePath } from '@/nail-art';
import { darkColors, lightColors } from '@/theme';

/** Colours of the three coats, bottom coat first, and of the ground of the icon. */
type Palette = { coats: readonly [string, string, string]; ground: string };

const COOL_COAT = '#7C9FC2';

export const PALETTES = {
  light: {
    coats: [COOL_COAT, lightColors.highlight, lightColors.feature],
    ground: lightColors.background,
  },
  dark: {
    coats: [COOL_COAT, lightColors.background, lightColors.highlight],
    ground: darkColors.background,
  },
  /** Greys that iOS colours itself when the Home Screen is tinted. */
  tinted: { coats: ['#6E6E6E', '#B4B4B4', '#FFFFFF'], ground: '#000000' },
} satisfies Record<string, Palette>;

/** Side of the square that everything here is drawn in. */
export const ICON_SIZE = 1024;

const NAIL = { width: 440, height: 682 };
/** How far each coat sits below the one on top of it, and the gap that keeps them apart. */
const COAT_OFFSET = 86;
const COAT_GAP = 18;

const OUTLINE = nailOutlinePath('almond', NAIL);

/** One almond nail as a stack of polish: every coat shows below the next one. No background. */
export function CoatMark({ coats }: Pick<Palette, 'coats'>) {
  const top = (ICON_SIZE - NAIL.height - COAT_OFFSET * (coats.length - 1)) / 2;
  return (
    // The layer lets the gaps cut through the coats without cutting through the ground.
    <Group layer transform={[{ translateX: (ICON_SIZE - NAIL.width) / 2 }, { translateY: top }]}>
      {coats.map((color, index) => (
        <Group key={color} transform={[{ translateY: COAT_OFFSET * (coats.length - 1 - index) }]}>
          <Path
            path={OUTLINE}
            style="stroke"
            strokeWidth={COAT_GAP * 2}
            strokeJoin="round"
            blendMode="clear"
          />
          <Path path={OUTLINE} color={color} />
        </Group>
      ))}
    </Group>
  );
}

/** The mark on a ground that fills the square. iOS rounds the corners itself. */
export function AppIcon({ coats, ground }: Palette) {
  return (
    <>
      <Fill color={ground} />
      <CoatMark coats={coats} />
    </>
  );
}
