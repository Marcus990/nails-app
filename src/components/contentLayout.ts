import { useWindowDimensions } from 'react-native';

import { spacing } from '@/theme';

const SIDE_PADDING = spacing.md;

/** Spacing around and between the contents of every screen. */
export const contentLayout = {
  gap: spacing.md,
  paddingHorizontal: SIDE_PADDING,
  paddingVertical: spacing.md,
} as const;

/** Cancels the side padding of a screen, for rows that scroll sideways from edge to edge. */
export const fullBleed = { marginHorizontal: -SIDE_PADDING } as const;

/** Width in points between the side paddings of a screen, for drawings that need an exact size. */
export function useContentWidth(): number {
  return useWindowDimensions().width - 2 * SIDE_PADDING;
}
