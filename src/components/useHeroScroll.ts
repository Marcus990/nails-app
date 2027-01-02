import { useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** Tells whether the clock still has the hero of a list behind it. */
export function useHeroScroll(hasHero: boolean, statusBarHeight: number) {
  const [heroHeight, setHeroHeight] = useState(Infinity);
  const [isPastHero, setIsPastHero] = useState(false);

  return {
    isBehindClock: hasHero && !isPastHero,
    onHeroLayout: ({ nativeEvent }: LayoutChangeEvent) => setHeroHeight(nativeEvent.layout.height),
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) =>
      // The list rests at minus the height of the status bar, with the hero below that bar.
      setIsPastHero(nativeEvent.contentOffset.y + 2 * statusBarHeight > heroHeight),
  };
}
