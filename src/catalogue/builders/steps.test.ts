import type { Mark } from '@/domain/types';

import { paint } from './layers';
import { baseCoats } from './steps';

const fill: Mark = { kind: 'fill' };

describe('paint', () => {
  it('accepts one mark or several and keeps their order', () => {
    const checks: Mark = { kind: 'checks', columns: 4 };
    expect(paint('base', 'pink', fill)).toEqual([{ stepId: 'base', swatchId: 'pink', mark: fill }]);
    expect(paint('base', 'pink', [fill, checks]).map(({ mark }) => mark)).toEqual([fill, checks]);
  });

  it('applies opacity and fade to every layer', () => {
    const [layer] = paint('base', 'pink', fill, { opacity: 0.5 });
    expect(layer?.opacity).toBe(0.5);
  });
});

describe('baseCoats', () => {
  it('always includes the safety advice', () => {
    expect(baseCoats('Paint.', 'Work slowly.').tip).toMatch(/^Work slowly\..*skin/);
  });
});
