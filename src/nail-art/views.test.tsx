import { render, screen } from '@testing-library/react-native';

import { buildGuide } from '@/domain/testing/buildGuide';

import { NailSet, NailView } from './index';

const guide = buildGuide();
const nail = {
  shape: guide.shape,
  length: guide.length,
  swatches: guide.swatches,
  layers: guide.nails[0]?.layers ?? [],
  width: 100,
};

describe('NailView', () => {
  it('reads as one labelled image of exactly the requested size', async () => {
    await render(<NailView {...nail} accessibilityLabel="Pink nail with a red dot" />);
    expect(screen.getByRole('image', { name: 'Pink nail with a red dot' })).toHaveStyle({
      width: 100,
      height: 175,
    });
  });

  it('stays hidden from screen readers without a label', async () => {
    await render(<NailView {...nail} />);
    expect(screen.queryByRole('image')).toBeNull();
  });
});

describe('NailSet', () => {
  it('reads as one labelled image of the requested width', async () => {
    await render(<NailSet guide={guide} width={300} accessibilityLabel="Cherry set" />);
    expect(screen.getByRole('image', { name: 'Cherry set' })).toHaveStyle({ width: 300 });
  });
});
