import { Button, Notice } from '@/components';
import type { Guide } from '@/domain/types';

import { usePainting } from './usePainting';

/** The main action of a guide: start painting it, or continue the set already started. */
export function PaintingActions({ guide }: { guide: Guide }) {
  const { status, retryLoad, start, resume } = usePainting(guide);

  if (status === 'error') {
    return (
      <Notice
        tone="problem"
        message="Your saved sets did not load, so painting cannot start yet."
        actions={[{ label: 'Try again', onPress: retryLoad }]}
      />
    );
  }
  if (resume) {
    return (
      <>
        <Button label="Continue painting" onPress={resume} />
        <Button label="Start a new set" variant="secondary" onPress={start} />
      </>
    );
  }
  return <Button label="Start painting" loading={status === 'loading'} onPress={start} />;
}
