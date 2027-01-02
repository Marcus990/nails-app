import { ImageFormat, type SkImage } from '@shopify/react-native-skia';

import type { Picture } from '@/drawing-service';

const JPEG_QUALITY = 90;

export const toPicture = (image: SkImage): Picture => ({
  image: image.encodeToBase64(ImageFormat.JPEG, JPEG_QUALITY),
  width: image.width(),
  height: image.height(),
});
