import {
  BANK_CARD_MM,
  POINTS_PER_MM_LIMITS,
  calibrateFromCard,
  cardShortSideInPoints,
} from './index';

const screenWidthPoints = 393;

describe('calibrateFromCard', () => {
  it('recovers the scale the card was drawn at, for the current screen', () => {
    const shortSidePoints = cardShortSideInPoints(6.04);
    expect(calibrateFromCard({ shortSidePoints, screenWidthPoints })).toEqual({
      ok: true,
      calibration: { pointsPerMm: expect.closeTo(6.04, 5), screenWidthPoints },
    });
  });

  it('fits the card on the narrowest supported screen', () => {
    expect(cardShortSideInPoints(326 / 2 / 25.4)).toBeLessThan(375);
  });

  it.each([
    ['too-small', BANK_CARD_MM.shortSide * (POINTS_PER_MM_LIMITS.min - 0.1)],
    ['too-large', BANK_CARD_MM.shortSide * (POINTS_PER_MM_LIMITS.max + 0.1)],
    ['invalid', 0],
    ['invalid', -300],
    ['invalid', Number.NaN],
    ['invalid', Infinity],
  ])('rejects a length that is %s (%s points)', (reason, shortSidePoints) => {
    expect(calibrateFromCard({ shortSidePoints, screenWidthPoints })).toEqual({
      ok: false,
      reason,
    });
  });

  it.each([0, -393, Number.NaN, Infinity])('rejects a screen width of %s', (width) => {
    const shortSidePoints = cardShortSideInPoints(6.04);
    expect(calibrateFromCard({ shortSidePoints, screenWidthPoints: width })).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });
});
