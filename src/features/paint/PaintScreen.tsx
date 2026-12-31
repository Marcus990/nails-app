import { EmptyState, Screen } from '@/components';

export type PaintScreenProps = { setId: string };

export function PaintScreen(_props: PaintScreenProps) {
  return (
    <Screen title="Paint" scroll>
      <EmptyState title="Set not available" message="Its painting steps will appear here." />
    </Screen>
  );
}
