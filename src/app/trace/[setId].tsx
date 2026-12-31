import { useLocalSearchParams } from 'expo-router';

import { TraceScreen } from '@/features/trace/TraceScreen';

export default function TraceRoute() {
  const { setId } = useLocalSearchParams<{ setId: string }>();
  return <TraceScreen setId={setId} />;
}
