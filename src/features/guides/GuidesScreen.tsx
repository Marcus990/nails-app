import { useRouter } from 'expo-router';

import { EmptyState, IconButton, Screen } from '@/components';

export function GuidesScreen() {
  const router = useRouter();
  return (
    <Screen
      title="Guides"
      titleAction={
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      }
      scroll
    >
      <EmptyState title="No guides yet" message="Nail designs to paint will appear here." />
    </Screen>
  );
}
