import { useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { filterGuides } from '@/catalogue';
import { EmptyState, IconButton, ListScreen } from '@/components';
import type { Guide, Theme } from '@/domain/types';

import { GuideCard } from './GuideCard';
import { PhotoEntry } from './PhotoEntry';
import { ThemeFilter } from './ThemeFilter';

/**
 * Every set is its own Skia canvas, so few are kept mounted. About three cards fit on a screen, and
 * a window of two screens keeps roughly half a screen ready above and below.
 */
const MOUNTED_CARDS = { initialNumToRender: 3, maxToRenderPerBatch: 2, windowSize: 2 };

const guideKey = (guide: Guide) => guide.id;

export function GuidesScreen() {
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>();
  const shownGuides = useMemo(() => filterGuides({ theme }), [theme]);

  // `navigate` ignores a second tap on the same guide, where `push` would open it twice.
  const openGuide = useCallback(
    (id: string) => router.navigate({ pathname: '/guide/[id]', params: { id } }),
    [router],
  );

  return (
    <ListScreen
      {...MOUNTED_CARDS}
      title="Guides"
      titleAction={
        <IconButton icon="settings" label="Settings" onPress={() => router.navigate('/settings')} />
      }
      header={
        <>
          <PhotoEntry onPress={() => router.navigate('/photo')} />
          <ThemeFilter selected={theme} onSelect={setTheme} />
        </>
      }
      data={shownGuides}
      keyExtractor={guideKey}
      renderItem={({ item }) => <GuideCard guide={item} onOpen={openGuide} />}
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
