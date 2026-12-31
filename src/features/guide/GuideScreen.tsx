import { EmptyState, Screen } from '@/components';

export type GuideScreenProps = { guideId: string };

export function GuideScreen(_props: GuideScreenProps) {
  return (
    <Screen title="Guide" scroll>
      <EmptyState
        title="Guide not available"
        message="Its colours and painting steps will appear here."
      />
    </Screen>
  );
}
