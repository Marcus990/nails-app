import { useRouter, type Href } from 'expo-router';
import { View } from 'react-native';

import { LinkRow, Screen } from '@/components';
import { useLibrary } from '@/library';

import { PaintingTally } from './PaintingTally';

const links: readonly { title: string; detail: string; href: Href }[] = [
  {
    title: 'Polish and nail sizes',
    detail: 'For drying times and outlines that fit',
    href: '/settings',
  },
  {
    title: 'Screen size',
    detail: 'Check that outlines are life-size',
    href: '/calibrate',
  },
];

/** Everything about the person: what they painted, and how the app is set up for them. */
export function YouScreen() {
  const router = useRouter();
  const { status, sets } = useLibrary();
  return (
    <Screen title="You" scroll>
      {status === 'ready' && <PaintingTally sets={sets} />}
      <View>
        {links.map(({ href, ...link }) => (
          <LinkRow key={link.title} {...link} onPress={() => router.navigate(href)} />
        ))}
      </View>
    </Screen>
  );
}
