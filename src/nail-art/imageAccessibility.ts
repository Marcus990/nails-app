import type { ViewProps } from 'react-native';

type ImageAccessibility = Pick<
  ViewProps,
  'accessible' | 'accessibilityRole' | 'accessibilityLabel' | 'accessibilityElementsHidden'
>;

/** Reads a drawing as one image, or hides it when a caption next to it already describes it. */
export function imageAccessibility(label: string | undefined): ImageAccessibility {
  return label
    ? { accessible: true, accessibilityRole: 'image', accessibilityLabel: label }
    : { accessible: false, accessibilityElementsHidden: true };
}
