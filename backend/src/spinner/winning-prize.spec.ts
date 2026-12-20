import {
  calculateWinningPrize,
  WINNING_PRIZE_MULTIPLIER,
} from './winning-prize';

describe('winning prize calculation', () => {
  it('returns 3x the selected winning colour purchase amount', () => {
    expect(WINNING_PRIZE_MULTIPLIER).toBe(3);
    expect(calculateWinningPrize(20)).toBe(60);
    expect(calculateWinningPrize(10.5)).toBe(31.5);
  });

  it('avoids floating point drift for small amounts', () => {
    expect(calculateWinningPrize(0.1)).toBe(0.3);
    expect(calculateWinningPrize(0.01)).toBe(0.03);
  });

  it('returns zero for a zero purchase amount', () => {
    expect(calculateWinningPrize(0)).toBe(0);
  });

  it('rejects negative or non-finite purchase amounts', () => {
    expect(() => calculateWinningPrize(-1)).toThrow(RangeError);
    expect(() => calculateWinningPrize(Number.NaN)).toThrow(RangeError);
    expect(() => calculateWinningPrize(Number.POSITIVE_INFINITY)).toThrow(
      RangeError,
    );
  });
});
