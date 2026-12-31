import { Canvas } from '@shopify/react-native-skia';
import { act, render } from '@testing-library/react-native';

import { NailCanvas } from './NailCanvas';

/** Added to the stand-in canvas by jest.setup.js. */
const { redraw } = Canvas as unknown as { redraw: jest.Mock };

beforeEach(() => {
  jest.useFakeTimers();
  redraw.mockClear();
});
afterEach(() => jest.useRealTimers());

const canvas = <NailCanvas size={{ width: 100, height: 175 }}>{null}</NailCanvas>;
const nextFrame = () => act(() => jest.advanceTimersByTime(100));

it('asks for its first frame again, so a view that iOS reuses is never left blank', async () => {
  await render(canvas);
  await nextFrame();
  expect(redraw).toHaveBeenCalledTimes(1);
});

it('does not draw after it has gone', async () => {
  const { unmount } = await render(canvas);
  await unmount();
  await nextFrame();
  expect(redraw).not.toHaveBeenCalled();
});
