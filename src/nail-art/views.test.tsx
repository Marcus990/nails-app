import { render, screen, userEvent } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { buildGuide } from '@/domain/testing/buildGuide';
import { FINGERS } from '@/domain/types';
import { touchTarget } from '@/theme';

import { NailSet, NailView } from './index';

/** A 320 point wide phone, less the screen margins. */
const SMALLEST_PHONE_CONTENT_WIDTH = 288;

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

  it('has no buttons unless asked for', async () => {
    await render(<NailSet guide={guide} width={300} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('reports which nail was pressed, on a target big enough for the smallest nail', async () => {
    const nails = FINGERS.map((finger) => ({ finger, layers: [] }));
    const onPress = jest.fn();
    await render(
      <NailSet
        guide={{ ...guide, nails }}
        width={SMALLEST_PHONE_CONTENT_WIDTH}
        nailButtons={{ label: (finger) => `Enlarge ${finger}`, onPress }}
      />,
    );
    expect(screen.getAllByRole('button')).toHaveLength(FINGERS.length);

    const pinky = screen.getByRole('button', { name: 'Enlarge pinky' });
    const { width, height } = StyleSheet.flatten(pinky.props.style);
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(touchTarget.minimum);

    await userEvent.press(pinky);
    expect(onPress).toHaveBeenCalledWith('pinky');
  });
});
