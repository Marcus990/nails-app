import { useLocalSearchParams } from 'expo-router';

import { PaintScreen } from '@/features/paint/PaintScreen';

export default function PaintRoute() {
  const { setId } = useLocalSearchParams<{ setId: string }>();
  return <PaintScreen setId={setId} />;
}
