import type { CalibrationStatus } from '@/measure';

/** Tells the user how far to trust life-size drawings on this screen. */
export const scaleDescriptions: Record<CalibrationStatus, string> = {
  measured: 'Measured with your card, so outlines are drawn at true size.',
  known: 'Set for this phone model. Check it with a bank card to be sure.',
  estimated: 'We do not know this phone’s screen, so sizes are a guess. Check it with a bank card.',
  outdated:
    'Your saved size does not match this screen, so it is not used. Check it again with a bank card.',
};
