import { Canvas, type CanvasRef } from '@shopify/react-native-skia';
import { useEffect, useRef, type ReactNode } from 'react';

import { imageAccessibility } from './imageAccessibility';

export type NailCanvasProps = {
  size: { width: number; height: number };
  accessibilityLabel?: string;
  children: ReactNode;
};

/** The surface every nail is drawn on. Use it instead of Skia's own `Canvas`. */
export function NailCanvas({ size, accessibilityLabel, children }: NailCanvasProps) {
  const canvas = useRef<CanvasRef>(null);

  // iOS reuses the native view when one drawing replaces another of the same size, and can lose
  // the first frame. Asking for the frame again once mounted keeps the nails from staying blank.
  useEffect(() => {
    const frame = requestAnimationFrame(() => canvas.current?.redraw());
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Canvas ref={canvas} style={size} {...imageAccessibility(accessibilityLabel)}>
      {children}
    </Canvas>
  );
}
