import type { Layer } from '@/domain/types';

import { visibleLayers } from './visibleLayers';

const layer = (stepId: string): Layer => ({ stepId, swatchId: 'red', mark: { kind: 'fill' } });
const layers = ['base', 'base', 'dots', 'gloss'].map(layer);
const stepIds = ['prep', 'base', 'dots', 'bow', 'gloss'];
const shown = (range: Parameters<typeof visibleLayers>[1]) =>
  visibleLayers(layers, range).map((item) => item.stepId);

describe('visibleLayers', () => {
  it('shows everything when no step is given', () => {
    expect(visibleLayers(layers, { stepIds })).toBe(layers);
  });

  it('includes every layer of the given step', () => {
    expect(shown({ throughStepId: 'base', stepIds })).toEqual(['base', 'base']);
    expect(shown({ throughStepId: 'gloss', stepIds })).toHaveLength(4);
  });

  it('understands steps that do not paint this nail', () => {
    expect(shown({ throughStepId: 'prep', stepIds })).toEqual([]);
    expect(shown({ throughStepId: 'bow', stepIds })).toEqual(['base', 'base', 'dots']);
  });

  it('falls back to painting order without the step list', () => {
    expect(shown({ throughStepId: 'base' })).toEqual(['base', 'base']);
    expect(shown({ throughStepId: 'dots' })).toEqual(['base', 'base', 'dots']);
  });

  it('shows everything for an unknown step', () => {
    expect(shown({ throughStepId: 'missing', stepIds })).toHaveLength(4);
  });

  it('handles a bare nail', () => {
    expect(visibleLayers([], { throughStepId: 'base' })).toEqual([]);
  });
});
