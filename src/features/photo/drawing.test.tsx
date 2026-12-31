import { AlphaType, ColorType, Group } from '@shopify/react-native-skia';

import { drawOffscreen, offscreenSkia, type Pixel } from '@/nail-art/testing/drawOffscreen';
import type { NailFrame } from '@/photo-analysis';

import { createStage, frameOnStage } from './frameGeometry';
import { FrameOutlinesScene } from './FrameOutlines';
import { PhotoNailScene } from './PhotoNail';

const photo = { width: 200, height: 100 };
/** A nail lying on its side, with its tip to the right. */
const frame: NailFrame = {
  id: 'frame-1',
  finger: 'index',
  center: { x: 0.5, y: 0.5 },
  width: 0.2,
  aspect: 1.75,
  rotation: Math.PI / 2,
};

/** Red right of the middle, blue left of it, and green in the lower half on both sides. */
function photoPixels(): Uint8Array {
  const data = new Uint8Array(photo.width * photo.height * 4).fill(255);
  for (let y = 0; y < photo.height; y++)
    for (let x = 0; x < photo.width; x++) {
      const isRight = x >= photo.width / 2;
      const isLow = y >= photo.height / 2;
      data.set([isRight ? 200 : 0, isLow ? 200 : 0, isRight ? 0 : 200], (y * photo.width + x) * 4);
    }
  return data;
}

async function photoImage() {
  const skia = await offscreenSkia();
  return skia.Image.MakeImage(
    { ...photo, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul },
    skia.Data.fromBytes(photoPixels()),
    photo.width * 4,
  );
}

describe('PhotoNailScene', () => {
  it('turns the nail upright: tip up, and not mirrored', async () => {
    const image = await photoImage();
    const size = { width: 80, height: 140 };
    const drawing = await drawOffscreen(
      <PhotoNailScene
        image={image}
        photo={photo}
        frame={frame}
        shape="square"
        length="medium"
        width={size.width}
      />,
      size,
    );
    // Turned back by a quarter, the right of the photo is up and its lower half is on the right.
    expect(drawing.pixelAt(20, 40)).toEqual<Pixel>({ red: 200, green: 0, blue: 0, alpha: 255 });
    expect(drawing.pixelAt(60, 40)).toEqual<Pixel>({ red: 200, green: 200, blue: 0, alpha: 255 });
    expect(drawing.pixelAt(20, 100)).toEqual<Pixel>({ red: 0, green: 0, blue: 200, alpha: 255 });
  });
});

describe('FrameOutlinesScene', () => {
  it('draws the outline where the frame is on the stage', async () => {
    const stage = createStage(photo, { width: 400, height: 200 });
    const drawing = await drawOffscreen(
      <Group>
        <FrameOutlinesScene
          frames={[frame]}
          selectedFrameId={frame.id}
          shape="square"
          stage={stage}
        />
      </Group>,
      stage.size,
    );
    const { center, width, height } = frameOnStage(frame, stage);
    // The nail lies on its side, so its height runs across the screen.
    expect(drawing.pixelAt(center.x + height / 2, center.y).alpha).toBeGreaterThan(200);
    expect(drawing.pixelAt(center.x, center.y + width / 2).alpha).toBeGreaterThan(200);
    expect(drawing.pixelAt(center.x, center.y).alpha).toBe(0);
    expect(drawing.pixelAt(center.x, center.y + height / 2).alpha).toBe(0);
  });
});
