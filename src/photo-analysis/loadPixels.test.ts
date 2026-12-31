import { Skia } from '@shopify/react-native-skia';
import { ImageManipulator } from 'expo-image-manipulator';
import { loadPixels, MAX_IMAGE_SIZE, preparePhoto } from './loadPixels';

jest.mock('@shopify/react-native-skia', () => ({
  AlphaType: { Unpremul: 3 },
  ColorType: { RGBA_8888: 4 },
  Skia: { Data: { fromURI: jest.fn() }, Image: { MakeImageFromEncoded: jest.fn() } },
}));
jest.mock('expo-image-manipulator', () => ({
  ImageManipulator: { manipulate: jest.fn() },
  SaveFormat: { JPEG: 'jpeg' },
}));

const pixels = new Uint8Array(2 * 1 * 4);
const skiaImage = {
  width: () => 2,
  height: () => 1,
  readPixels: jest.fn(),
  dispose: jest.fn(),
};
const rendered = { saveAsync: jest.fn(), release: jest.fn() };
const context = { renderAsync: jest.fn(), release: jest.fn() };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(ImageManipulator.manipulate).mockReturnValue(context as never);
  context.renderAsync.mockResolvedValue(rendered);
  rendered.saveAsync.mockResolvedValue({ uri: 'file:///small.jpg', width: 2, height: 1 });
  jest.mocked(Skia.Image.MakeImageFromEncoded).mockReturnValue(skiaImage as never);
  skiaImage.readPixels.mockReturnValue(pixels);
});

const prepared = { uri: 'file:///small.jpg', width: 2, height: 1 };

describe('preparePhoto', () => {
  it('saves a copy of a limited size', async () => {
    await expect(preparePhoto('file:///photo.heic')).resolves.toEqual(prepared);
    expect(ImageManipulator.manipulate).toHaveBeenCalledWith('file:///photo.heic', {
      maxWidth: MAX_IMAGE_SIZE,
      maxHeight: MAX_IMAGE_SIZE,
    });
  });

  it('releases native images', async () => {
    await preparePhoto('file:///photo.heic');
    expect(rendered.release).toHaveBeenCalled();
    expect(context.release).toHaveBeenCalled();
  });

  it('reports a photo that cannot be opened', async () => {
    context.renderAsync.mockRejectedValue(new Error('missing'));
    await expect(preparePhoto('file:///photo.heic')).rejects.toMatchObject({
      code: 'invalid-image',
    });
  });
});

describe('loadPixels', () => {
  it('reads the prepared copy as RGBA', async () => {
    await expect(loadPixels(prepared)).resolves.toEqual({ width: 2, height: 1, data: pixels });
    expect(Skia.Data.fromURI).toHaveBeenCalledWith('file:///small.jpg');
    expect(skiaImage.readPixels).toHaveBeenCalledWith(
      0,
      0,
      expect.objectContaining({ width: 2, height: 1, colorType: 4 }),
    );
    expect(skiaImage.dispose).toHaveBeenCalled();
  });

  it.each([
    ['is missing', () => jest.mocked(Skia.Data.fromURI).mockRejectedValue(new Error('missing'))],
    ['cannot be decoded', () => jest.mocked(Skia.Image.MakeImageFromEncoded).mockReturnValue(null)],
    ['has no readable pixels', () => skiaImage.readPixels.mockReturnValue(null)],
  ])('reports a photo that %s', async (_problem, arrange) => {
    arrange();
    await expect(loadPixels(prepared)).rejects.toMatchObject({ code: 'invalid-image' });
  });
});
