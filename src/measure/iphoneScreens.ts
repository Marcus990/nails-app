/**
 * How a screen maps points to physical size. `widthPoints` is the width iOS reports at the standard
 * Display Zoom setting; `widthPixels` and `pixelsPerInch` describe the physical panel.
 */
export type Screen = { widthPoints: number; widthPixels: number; pixelsPerInch: number };

const screen = (widthPoints: number, widthPixels: number, pixelsPerInch: number): Screen => ({
  widthPoints,
  widthPixels,
  pixelsPerInch,
});

/** Used for phones that are not in the table. Every recent single-screen iPhone has this density. */
export const DEFAULT_SCREEN = screen(393, 1179, 460);

/**
 * Screens by model identifier, for phones that run iOS 16.4 or later (the oldest Expo supports).
 *
 * Sources: Apple's technical specifications for resolution and density, ios-resolution.com for point
 * sizes, and Wikipedia's "List of iPhone models" and The Apple Wiki for identifiers.
 *
 * Add a phone only once its identifier and screen are confirmed. Folding iPhones are left out because
 * their two screens have different densities, so one identifier does not give one scale.
 */
export const IPHONE_SCREENS: Readonly<Record<string, Screen>> = {
  'iPhone10,1': screen(375, 750, 326), // 8
  'iPhone10,4': screen(375, 750, 326), // 8
  'iPhone10,2': screen(414, 1080, 401), // 8 Plus: draws at 1242 px, then scales down to the panel
  'iPhone10,5': screen(414, 1080, 401), // 8 Plus
  'iPhone10,3': screen(375, 1125, 458), // X
  'iPhone10,6': screen(375, 1125, 458), // X
  'iPhone11,2': screen(375, 1125, 458), // XS
  'iPhone11,4': screen(414, 1242, 458), // XS Max
  'iPhone11,6': screen(414, 1242, 458), // XS Max
  'iPhone11,8': screen(414, 828, 326), // XR
  'iPhone12,1': screen(414, 828, 326), // 11
  'iPhone12,3': screen(375, 1125, 458), // 11 Pro
  'iPhone12,5': screen(414, 1242, 458), // 11 Pro Max
  'iPhone12,8': screen(375, 750, 326), // SE (2nd generation)
  'iPhone13,1': screen(375, 1080, 476), // 12 mini: draws at 1125 px, then scales down to the panel
  'iPhone13,2': screen(390, 1170, 460), // 12
  'iPhone13,3': screen(390, 1170, 460), // 12 Pro
  'iPhone13,4': screen(428, 1284, 458), // 12 Pro Max
  'iPhone14,2': screen(390, 1170, 460), // 13 Pro
  'iPhone14,3': screen(428, 1284, 458), // 13 Pro Max
  'iPhone14,4': screen(375, 1080, 476), // 13 mini: scales down like the 12 mini
  'iPhone14,5': screen(390, 1170, 460), // 13
  'iPhone14,6': screen(375, 750, 326), // SE (3rd generation)
  'iPhone14,7': screen(390, 1170, 460), // 14
  'iPhone14,8': screen(428, 1284, 458), // 14 Plus
  'iPhone15,2': screen(393, 1179, 460), // 14 Pro
  'iPhone15,3': screen(430, 1290, 460), // 14 Pro Max
  'iPhone15,4': screen(393, 1179, 460), // 15
  'iPhone15,5': screen(430, 1290, 460), // 15 Plus
  'iPhone16,1': screen(393, 1179, 460), // 15 Pro
  'iPhone16,2': screen(430, 1290, 460), // 15 Pro Max
  'iPhone17,1': screen(402, 1206, 460), // 16 Pro
  'iPhone17,2': screen(440, 1320, 460), // 16 Pro Max
  'iPhone17,3': screen(393, 1179, 460), // 16
  'iPhone17,4': screen(430, 1290, 460), // 16 Plus
  'iPhone17,5': screen(390, 1170, 460), // 16e
  'iPhone18,1': screen(402, 1206, 460), // 17 Pro
  'iPhone18,2': screen(440, 1320, 460), // 17 Pro Max
  'iPhone18,3': screen(402, 1206, 460), // 17
  'iPhone18,4': screen(420, 1260, 460), // Air
  'iPhone18,5': screen(390, 1170, 460), // 17e
  'iPhone19,2': screen(402, 1206, 460), // 18 Pro
  'iPhone19,3': screen(440, 1320, 460), // 18 Pro Max
  'iPhone19,7': screen(440, 1320, 460), // 18 Pro Max
};
