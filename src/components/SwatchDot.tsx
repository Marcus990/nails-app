import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

const DEFAULT_DOT_SIZE = 24;

export type SwatchDotProps = {
  hex: string;
  /** Colour name read by VoiceOver, such as "Cherry red". */
  name: string;
  /** Diameter in points. */
  size?: number;
};

/** A polish colour. The outline keeps shades close to the surface colour visible. */
export function SwatchDot({ hex, name, size = DEFAULT_DOT_SIZE }: SwatchDotProps) {
  const colors = useTheme();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      style={[
        styles.dot,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: hex,
          borderColor: colors.textMuted,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  dot: { borderWidth: StyleSheet.hairlineWidth },
});
