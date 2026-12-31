import { Group, Image, type SkImage } from '@shopify/react-native-skia';

import type { NailLength, NailShape } from '@/domain/types';
import { nailAspect, NailCanvas, nailOutlinePath } from '@/nail-art';
import type { NailFrame, PreparedPhoto } from '@/photo-analysis';

type PhotoNailSceneProps = {
  /** Null while the photo loads. */
  image: SkImage | null;
  photo: Pick<PreparedPhoto, 'width' | 'height'>;
  frame: NailFrame;
  shape: NailShape;
  length: NailLength;
  /** In points. The height follows from `length`, like that of a drawn nail. */
  width: number;
};

/**
 * One nail cut out of the photo and turned upright, with its top left corner at the origin. Draw it
 * inside a `NailCanvas`.
 */
export function PhotoNailScene({ image, photo, frame, shape, length, width }: PhotoNailSceneProps) {
  const height = width * nailAspect(length);
  const frameWidth = frame.width * photo.width;
  return (
    <Group clip={nailOutlinePath(shape, { width, height })}>
      <Group
        transform={[
          { translateX: width / 2 },
          { translateY: height / 2 },
          { scaleX: width / frameWidth },
          { scaleY: height / (frameWidth * frame.aspect) },
          { rotate: -frame.rotation },
          { translateX: -frame.center.x * photo.width },
          { translateY: -frame.center.y * photo.height },
        ]}
      >
        <Image image={image} x={0} y={0} width={photo.width} height={photo.height} fit="fill" />
      </Group>
    </Group>
  );
}

type PhotoNailProps = PhotoNailSceneProps & { accessibilityLabel: string };

/** A nail from the photo, to hold against the drawn one. */
export function PhotoNail({ accessibilityLabel, ...scene }: PhotoNailProps) {
  return (
    <NailCanvas
      size={{ width: scene.width, height: scene.width * nailAspect(scene.length) }}
      accessibilityLabel={accessibilityLabel}
    >
      <PhotoNailScene {...scene} />
    </NailCanvas>
  );
}
