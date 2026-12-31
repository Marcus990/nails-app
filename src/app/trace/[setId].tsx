import { useLocalSearchParams } from 'expo-router';

import { TraceScreen } from '@/features/trace/TraceScreen';

type TraceParams = { setId: string; stepId?: string; finger?: string };

export default function TraceRoute() {
  const { setId, stepId, finger } = useLocalSearchParams<TraceParams>();
  // The key starts over when a link asks for another nail or step while this screen is open.
  return (
    <TraceScreen
      key={[setId, stepId, finger].join('/')}
      setId={setId}
      stepId={stepId}
      finger={finger}
    />
  );
}
