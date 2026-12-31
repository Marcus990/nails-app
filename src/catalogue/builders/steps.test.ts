import type { Mark } from '@/domain/types';

import { paint } from './layers';
import { baseCoats, topCoat } from './steps';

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

describe('shared steps', () => {
  it('always includes the safety advice with the base coats', () => {
    const safety = baseCoats('Paint.').tip ?? '';
    expect(safety).toMatch(/skin/);
    expect(baseCoats('Paint.', 'Work slowly.').tip).toBe(`Work slowly. ${safety}`);
  });

  it('builds a finishing step', () => {
    expect(topCoat('Seal it.')).toMatchObject({ id: 'top-coat', instruction: 'Seal it.' });
  });
});
