import { EmptyState, Screen } from '@/components';

export type TraceScreenProps = { setId: string };

export function TraceScreen(_props: TraceScreenProps) {
  return (
    <Screen title="Trace" scroll>
      <EmptyState title="Set not available" message="Its life-size outlines will appear here." />
    </Screen>
  );
}
