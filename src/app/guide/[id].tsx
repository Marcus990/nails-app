import { useLocalSearchParams } from 'expo-router';

import { GuideScreen } from '@/features/guide/GuideScreen';

export default function GuideRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <GuideScreen guideId={id} />;
}
