import { StyleSheet, Text, View } from 'react-native';

import { fontFamilies, useTheme } from '@/theme';

const NUMERAL_SIZE = 300;

/** The number of the step, very large and faint behind the nails. The text above says it too. */
export function StepNumeral({ number }: { number: number }) {
  const colors = useTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.layer}
    >
      <Text
        allowFontScaling={false}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.numeral, { color: colors.surfaceStrong }]}
      >
        {number}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0 },
  numeral: {
    fontFamily: fontFamilies.display,
    fontSize: NUMERAL_SIZE,
    lineHeight: NUMERAL_SIZE,
    textAlign: 'center',
  },
});
