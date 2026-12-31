import { buildGuide } from '@/domain/testing/buildGuide';

import { initialSelection, traceContent } from './traceContent';

const guide = buildGuide({
  nails: [...buildGuide().nails, { finger: 'ring', layers: [] }],
});

describe('initialSelection', () => {
  it('uses the requested finger and step', () => {
    expect(initialSelection(guide, { finger: 'ring', stepId: 'dots' })).toEqual({
      finger: 'ring',
      stepId: 'dots',
    });
  });

  it.each([{}, { finger: 'thumb', stepId: 'gone' }, { finger: 'toe', stepId: '' }])(
    'falls back to the first finger and all steps for %j',
    (requested) => {
      expect(initialSelection(guide, requested)).toEqual({ finger: 'index', stepId: undefined });
    },
  );
});

describe('traceContent', () => {
  const stepsOf = (layers: readonly { stepId: string }[]) => layers.map(({ stepId }) => stepId);

  it('holds the whole design for all steps', () => {
    const content = traceContent(guide, { finger: 'index' });
    expect(stepsOf(content.layers)).toEqual(['base', 'dots']);
    expect(content.earlierLayers).toEqual([]);
    expect(content.gap).toBeUndefined();
  });

  it('separates a step from the ones before it', () => {
    const content = traceContent(guide, { finger: 'index', stepId: 'dots' });
    expect(stepsOf(content.layers)).toEqual(['dots']);
    expect(stepsOf(content.earlierLayers)).toEqual(['base']);
  });

  it('says when a full coat leaves nothing to trace', () => {
    expect(traceContent(guide, { finger: 'index', stepId: 'base' }).gap).toBe('no-lines');
  });

  it('says when a step skips the nail', () => {
    expect(traceContent(guide, { finger: 'ring', stepId: 'dots' }).gap).toBe('not-painted');
    expect(traceContent(guide, { finger: 'thumb', stepId: 'dots' }).gap).toBe('not-painted');
  });
});
