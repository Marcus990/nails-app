import { File, Paths } from 'expo-file-system';
import { isAvailableAsync, shareAsync } from 'expo-sharing';

import { buildGuide } from '@/domain/testing/buildGuide';
import type { Swatch } from '@/domain/types';

import { drawShareImage } from './drawShareImage';
import { SHARE_IMAGE_SIZE, shareImageLayout } from './shareImageLayout';
import { shareSet } from './shareSet';
import { drawSharedSet } from './testing/drawSharedSet';

jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn() }));
jest.mock('./drawShareImage', () => ({ drawShareImage: jest.fn() }));

const guide = buildGuide();
const LONG_TITLE =
  'A wonderfully long name for the nails I wore to my best friend’s wedding in June';

function swatches(count: number): Swatch[] {
  const extra = Array.from({ length: count - guide.swatches.length }, (_, index) => ({
    id: `extra-${index}`,
    name: `Extra colour ${index}`,
    hex: '#00AA00',
  }));
  return [...guide.swatches, ...extra];
}

describe('the shared picture', () => {
  it('shows the nails and the colours at story size', async () => {
    const { drawing, text } = await drawSharedSet(guide);
    const layout = shareImageLayout({
      titleHeight: text.title.getHeight(),
      swatchCount: 2,
      wordmarkHeight: text.wordmark.getHeight(),
    });
    const [pink, red] = layout.swatches;
    expect(drawing.pixelAt(pink!.dot.x, pink!.dot.y)).toEqual(rgb(0xf6, 0xcf, 0xd8));
    expect(drawing.pixelAt(red!.dot.x, red!.dot.y)).toEqual(rgb(0xb3, 0x12, 0x2d));
    // The only nail has a red dot in its middle.
    const { x, y, width, height } = layout.nails;
    expect(drawing.pixelAt(x + width / 2, y + height / 2)).toEqual(rgb(0xb3, 0x12, 0x2d));
    expect(drawing.pixelAt(SHARE_IMAGE_SIZE.width - 1, SHARE_IMAGE_SIZE.height - 1).alpha).toBe(
      255,
    );
  });

  it('makes a long title smaller, and shortens it only after two small lines', async () => {
    const titleHeight = async (title: string) =>
      (await drawSharedSet({ ...guide, title })).text.title.getHeight();
    const oneLine = await titleHeight('Test guide');
    const twoLines = await titleHeight('Bows for my sister’s wedding');
    const small = await titleHeight('Daisies for my sister’s garden wedding in June');
    const shortened = await titleHeight(LONG_TITLE.repeat(3));
    expect(twoLines).toBeCloseTo(oneLine * 2, 0);
    expect(small).toBeLessThan(twoLines);
    expect(small).toBeGreaterThan(oneLine);
    expect(shortened).toBeLessThanOrEqual(small);
    expect(shortened).toBeGreaterThan(oneLine);
  });

  it('shows up to eight colours and counts the rest', async () => {
    const eight = await drawSharedSet({ ...guide, swatches: swatches(8) });
    expect(eight.text.colours.every(({ hex }) => hex)).toBe(true);
    const ten = await drawSharedSet({ ...guide, swatches: swatches(10) });
    expect(ten.text.colours).toHaveLength(8);
    expect(ten.text.colours[7]?.hex).toBeUndefined();
  });

  it('keeps most of the height for the nails in the fullest picture', async () => {
    const layout = shareImageLayout({ titleHeight: 220, swatchCount: 8, wordmarkHeight: 41 });
    expect(layout.nails.height).toBeGreaterThan(600);
  });
});

function rgb(red: number, green: number, blue: number) {
  return { red, green, blue, alpha: 255 };
}

describe('shareSet', () => {
  const picture = new Uint8Array([137, 80, 78, 71]);

  beforeEach(() => {
    jest.mocked(isAvailableAsync).mockResolvedValue(true);
    jest.mocked(shareAsync).mockReset().mockResolvedValue();
    jest.mocked(drawShareImage).mockReset().mockResolvedValue(picture);
  });

  it('saves the picture and opens the share sheet, also a second time', async () => {
    await shareSet(guide);
    await expect(shareSet(guide)).resolves.toBe('shared');
    const file = new File(Paths.cache, 'coat-by-coat.png');
    expect(shareAsync).toHaveBeenLastCalledWith(file.uri);
    expect(await file.bytes()).toEqual(picture);
  });

  it('draws nothing when sharing is unavailable', async () => {
    jest.mocked(isAvailableAsync).mockResolvedValue(false);
    await expect(shareSet(guide)).resolves.toBe('unavailable');
    expect(drawShareImage).not.toHaveBeenCalled();
  });

  it('reports a picture that cannot be drawn', async () => {
    jest.mocked(drawShareImage).mockRejectedValue(new Error('No memory'));
    await expect(shareSet(guide)).rejects.toThrow('No memory');
    expect(shareAsync).not.toHaveBeenCalled();
  });
});
