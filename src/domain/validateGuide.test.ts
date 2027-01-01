import { buildGuide } from './testing/buildGuide';
import { validateGuide } from './validateGuide';

describe('validateGuide', () => {
  it('accepts a complete guide', () => {
    expect(validateGuide(buildGuide())).toEqual([]);
  });

  it('reports layers that point at missing steps and swatches', () => {
    const guide = buildGuide({
      nails: [
        { finger: 'index', layers: [{ stepId: 'x', swatchId: 'y', mark: { kind: 'fill' } }] },
      ],
    });
    expect(validateGuide(guide)).toEqual(['uses unknown step "x"', 'uses unknown swatch "y"']);
  });

  it('reports step text that refers to a missing swatch', () => {
    const [base, ...others] = buildGuide().steps;
    const steps = [{ ...base!, instruction: 'Paint every nail {navy}.' }, ...others];
    expect(validateGuide(buildGuide({ steps }))).toEqual([
      'step "base" refers to unknown swatch "navy"',
    ]);
  });

  it('reports layers painted out of step order', () => {
    const guide = buildGuide();
    guide.nails[0]!.layers.reverse();
    expect(validateGuide(guide)).toContain('paints index layers out of step order');
  });

  it('reports invalid colours, repeated ids and missing content', () => {
    const swatch = { id: 'base', name: 'Base', hex: 'pink' };
    const guide = buildGuide({ swatches: [swatch, swatch], steps: [], nails: [] });
    expect(validateGuide(guide)).toEqual(
      expect.arrayContaining([
        'has no steps',
        'needs one to five nails',
        'repeats swatch "base"',
        'swatch "base" has an invalid colour',
      ]),
    );
  });

  it('reports a step without a tool', () => {
    const [step] = buildGuide().steps;
    const guide = buildGuide({ steps: [{ ...step!, tools: [] }, buildGuide().steps[1]!] });
    expect(validateGuide(guide)).toEqual(['step "base" has no tool']);
  });

  it('names the nail, mark and step of a layer that cannot be drawn', () => {
    const guide = buildGuide();
    guide.nails[0]!.layers[1] = {
      stepId: 'dots',
      swatchId: 'red',
      mark: { kind: 'dots', centers: [], radius: 0.1 },
      opacity: 2,
      fade: { from: 'tip', extent: 0 },
    };
    expect(validateGuide(guide)).toEqual([
      'index dots in step "dots": number of centers must be at least 1',
      'index dots in step "dots": opacity must be from 0 to 1',
      'index dots in step "dots": fade extent must be more than 0',
    ]);
  });
});
