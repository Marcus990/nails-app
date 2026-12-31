import {
  BANK_CARD_MM,
  POINTS_PER_MM_LIMITS,
  calibrateFromCard,
  cardShortSideInPoints,
} from './index';

describe('calibrateFromCard', () => {
  it('recovers the scale the card was drawn at', () => {
    const result = calibrateFromCard(cardShortSideInPoints(6.04));
    expect(result).toEqual({ ok: true, pointsPerMm: expect.closeTo(6.04, 5) });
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
  ])('rejects a length that is %s (%s points)', (reason, points) => {
    expect(calibrateFromCard(points)).toEqual({ ok: false, reason });
  });
});
