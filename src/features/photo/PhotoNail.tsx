import { Canvas, Group, Image, type SkImage } from '@shopify/react-native-skia';

import type { NailLength, NailShape } from '@/domain/types';
import { nailAspect, nailOutlinePath } from '@/nail-art';
import type { NailFrame, PreparedPhoto } from '@/photo-analysis';

type PhotoNailProps = {
  /** Null while the photo loads. */
  image: SkImage | null;
  photo: PreparedPhoto;
  frame: NailFrame;
  shape: NailShape;
  length: NailLength;
  /** In points. The height follows from `length`, like that of a drawn nail. */
  width: number;
  accessibilityLabel: string;
};

/** One nail cut out of the photo and turned upright, to hold against the drawn one. */
export function PhotoNail({
  image,
  photo,
  frame,
  shape,
  length,
  width,
  accessibilityLabel,
}: PhotoNailProps) {
  const size = { width, height: width * nailAspect(length) };
  const frameWidth = frame.width * photo.width;
  return (
    <Canvas
      style={size}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Group clip={nailOutlinePath(shape, size)}>
        <Group
          transform={[
            { translateX: size.width / 2 },
            { translateY: size.height / 2 },
            { scaleX: size.width / frameWidth },
            { scaleY: size.height / (frameWidth * frame.aspect) },
            { rotate: -frame.rotation },
            { translateX: -frame.center.x * photo.width },
            { translateY: -frame.center.y * photo.height },
          ]}
        >
          <Image image={image} x={0} y={0} width={photo.width} height={photo.height} fit="fill" />
        </Group>
      </Group>
    </Canvas>
  );
}
