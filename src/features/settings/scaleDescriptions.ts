import type { CalibrationStatus } from '@/measure';

/** Tells the user how far to trust life-size drawings on this screen. */
export const scaleDescriptions: Record<CalibrationStatus, string> = {
  measured: 'Measured with your card. Outlines are true size.',
  known: 'Set for this phone model. Check it with a bank card to be sure.',
  estimated: 'Sizes are a guess on this phone. Check them with a bank card.',
  outdated: 'Your saved size is for another screen. Check it again with a bank card.',
};
