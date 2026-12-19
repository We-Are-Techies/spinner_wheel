export const WINNING_PRIZE_MULTIPLIER = 3;

/**
 * The winning prize is 3× the winning colour's purchase amount. The customer
 * is charged only the original purchase amount.
 */
export const calculateWinningPrize = (purchaseAmount: number): number => {
  if (!Number.isFinite(purchaseAmount) || purchaseAmount < 0) {
    throw new RangeError(
      'Purchase amount must be a non-negative finite number',
    );
  }

  return (Math.round(purchaseAmount * 100) * WINNING_PRIZE_MULTIPLIER) / 100;
};
