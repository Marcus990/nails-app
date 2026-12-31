import { useLocalSearchParams } from 'expo-router';

import { SetScreen } from '@/features/set/SetScreen';

export default function SetRoute() {
  const { setId } = useLocalSearchParams<{ setId: string }>();
  return <SetScreen setId={setId} />;
}
