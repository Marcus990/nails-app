import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { featuredGuide, filterGuides, guides } from '@/catalogue';
import { AppText, EmptyState, LinkRow, ListScreen } from '@/components';
import type { Guide, Theme } from '@/domain/types';

import { FeaturedGuide } from './FeaturedGuide';
import { GuideRow } from './GuideRow';
import { ThemeFilter } from './ThemeFilter';

/**
 * Every set is its own Skia canvas, so few are kept mounted. About four rows fit below the opening
 * picture, and a window of two screens keeps roughly half a screen ready above and below.
 */
const MOUNTED_ROWS = { initialNumToRender: 4, maxToRenderPerBatch: 2, windowSize: 2 };

const guideKey = (guide: Guide) => guide.id;

export function GuidesScreen() {
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>();
  const [featured] = useState(() => featuredGuide(guides, new Date()));
  const shownGuides = useMemo(
    // A theme lists all of its guides. Without one, the opening picture need not come twice.
    () => filterGuides({ theme }).filter((guide) => theme !== undefined || guide !== featured),
    [theme, featured],
  );

  // `navigate` ignores a second tap on the same guide, where `push` would open it twice.
  const openGuide = useCallback(
    (id: string) => router.navigate({ pathname: '/guide/[id]', params: { id } }),
    [router],
  );

  return (
    <ListScreen
      {...MOUNTED_ROWS}
      hero={featured && <FeaturedGuide guide={featured} onOpen={openGuide} />}
      header={
        <>
          <LinkRow
            title="Turn a photo into steps"
            detail="Any nails you love, with colours and painting steps"
            onPress={() => router.navigate('/photo')}
          />
          <AppText variant="title">More to paint</AppText>
          <ThemeFilter selected={theme} onSelect={setTheme} />
        </>
      }
      data={shownGuides}
      keyExtractor={guideKey}
      renderItem={({ item }) => <GuideRow guide={item} onOpen={openGuide} />}
      empty={
        <EmptyState
          title="No guides in this theme yet"
          message="Try another theme, or look through all the guides."
          action={{ label: 'Show all guides', onPress: () => setTheme(undefined) }}
        />
      }
    />
  );
}
