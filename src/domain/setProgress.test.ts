import { isSetFinished, paintedSoFar, progressText, setProgress } from './setProgress';
import { buildGuide } from './testing/buildGuide';
import type { SavedSet } from './types';

const time = '2026-01-01T00:00:00.000Z';
const guide = buildGuide();
const withDone = (...completedStepIds: string[]): SavedSet => ({
  id: 'set-1',
  guide,
  completedStepIds,
  createdAt: time,
  updatedAt: time,
});

describe('setProgress', () => {
  it.each([
    [[], 'Not started', 0],
    [['base'], 'Step 2 of 2', 1],
    [['dots'], 'Step 1 of 2', 1],
    [['base', 'dots'], 'Finished', 2],
    [['missing'], 'Not started', 0],
  ])('describes %j as %s', (done, text, completed) => {
    const progress = setProgress(withDone(...done));
    expect(progressText(progress)).toBe(text);
    expect(progress).toMatchObject({ completed, total: 2 });
  });
});

describe('isSetFinished', () => {
  it('needs every step', () => {
    expect(isSetFinished(withDone('base'))).toBe(false);
    expect(isSetFinished(withDone('dots', 'base'))).toBe(true);
  });
});

describe('paintedSoFar', () => {
  const painted = (...done: string[]) =>
    paintedSoFar(withDone(...done)).nails[0]?.layers.map(({ stepId }) => stepId);

  it('keeps only the layers of finished steps', () => {
    expect(painted()).toEqual([]);
    expect(painted('dots')).toEqual(['dots']);
    expect(painted('base', 'dots')).toEqual(['base', 'dots']);
  });

  it('leaves the saved guide unchanged', () => {
    paintedSoFar(withDone());
    expect(guide.nails[0]?.layers).toHaveLength(2);
  });
});
