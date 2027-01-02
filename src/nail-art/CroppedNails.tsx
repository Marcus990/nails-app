import { StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Guide } from '@/domain/types';

import { NailSet } from './NailSet';

/** Wider than the screen, so that only the middle nails show, large and cropped. */
const WIDTH_SHARE = 2.1;
const TILT = '-9deg';

export type CroppedNailsProps = { guide: Guide; height: number; outlineColor: string };

/** Nails so close that they fill the width of the screen. A decoration, hidden from VoiceOver. */
export function CroppedNails({ guide, height, outlineColor }: CroppedNailsProps) {
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.frame, { height }]}>
      <View style={styles.nails}>
        <NailSet guide={guide} width={width * WIDTH_SHARE} outlineColor={outlineColor} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  nails: { transform: [{ rotate: TILT }] },
});
