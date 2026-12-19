import { describe, expect, it } from 'vitest';
import type { UserPurchase } from '../context/spinnerTypes';
import {
  calculatePurchaseTotal,
  createIdempotencyKey,
  formatDateTime,
  formatInr,
  getPurchaseResultDetails,
  purchaseStatusClassName,
  purchaseStatusLabel,
} from './purchases';

const winningPurchase: UserPurchase = {
  id: 12,
  reference: 'PUR-000012',
  status: 'pending',
  currency: 'INR',
  totalAmount: 20,
  paymentReference: null,
  paidAt: null,
  createdAt: '2026-12-19T10:00:00.000Z',
  spinner: {
    id: 7,
    spinnerName: 'Lucky Seven',
    startDate: null,
    endDate: null,
    startTime: null,
    endTime: null,
    activeStatus: true,
  },
  winningColorId: 4,
  winningColor: {
    id: 4,
    colorName: 'Green',
    colorSlug: 'green',
    hexCode: '#4CD964',
  },
  winningPrizeAmount: 60,
  isWinner: true,
  selections: [
    {
      id: 31,
      colorId: 4,
      colorName: 'Green',
      colorSlug: 'green',
      colorHex: '#4CD964',
      amount: 20,
      isWinningResult: true,
    },
  ],
};

describe('purchase helpers', () => {
  it('sums the selected colors amounts', () => {
    const assignments = [
      { amount: 10 },
      { amount: 20 },
      { amount: 5.5 },
    ];

    expect(calculatePurchaseTotal(assignments)).toBe(35.5);
  });

  it('avoids floating point drift when summing', () => {
    expect(calculatePurchaseTotal([{ amount: 0.1 }, { amount: 0.2 }])).toBe(
      0.3,
    );
  });

  it('treats missing amounts as zero', () => {
    expect(
      calculatePurchaseTotal([{ amount: null }, {}, { amount: 7 }]),
    ).toBe(7);
  });

  it('formats purchase timestamps and preserves invalid values', () => {
    expect(formatDateTime('not-a-date')).toBe('not-a-date');
    expect(formatDateTime('2026-12-19T10:30:00.000Z')).not.toBe(
      '2026-12-19T10:30:00.000Z',
    );
  });

  it('labels payment status honestly', () => {
    expect(purchaseStatusLabel('pending')).toBe('Pending / Unpaid');
    expect(purchaseStatusLabel('paid')).toBe('Paid');
    expect(purchaseStatusClassName('pending')).toContain('yellow');
    expect(purchaseStatusClassName('paid')).toContain('green');
  });

  it('formats INR amounts', () => {
    expect(formatInr(1234.5)).toBe('₹1,234.5');
    expect(formatInr(0)).toBe('₹0');
  });

  it('generates UUID idempotency keys', () => {
    expect(createIdempotencyKey()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it('presents the server 3× prize with the winning colour purchase amount', () => {
    const details = getPurchaseResultDetails(winningPurchase);

    expect(details.isWinner).toBe(true);
    expect(details.winningColorName).toBe('Green');
    expect(details.winningColorHex).toBe('#4CD964');
    expect(details.winningPurchaseAmount).toBe(20);
    expect(details.winningPrizeAmount).toBe(60);
    expect(details.status).toBe('pending');
    expect(purchaseStatusLabel(details.status)).toBe('Pending / Unpaid');
  });

  it('does not recalculate the server prize in the browser', () => {
    const details = getPurchaseResultDetails({
      ...winningPurchase,
      winningPrizeAmount: 75,
    });

    expect(details.winningPurchaseAmount).toBe(20);
    expect(details.winningPrizeAmount).toBe(75);
  });

  it('summarizes losing results with selected colours and purchase amounts', () => {
    const details = getPurchaseResultDetails({
      ...winningPurchase,
      isWinner: false,
      winningColorId: 7,
      winningColor: {
        id: 7,
        colorName: 'Purple',
        colorSlug: 'purple',
        hexCode: '#AF52DE',
      },
      selections: [
        {
          id: 31,
          colorId: 2,
          colorName: 'Orange',
          colorSlug: 'orange',
          colorHex: '#FF9500',
          amount: 10,
          isWinningResult: false,
        },
      ],
    });

    expect(details.isWinner).toBe(false);
    expect(details.winningSelection).toBeNull();
    expect(details.winningPurchaseAmount).toBeNull();
    expect(details.selections).toHaveLength(1);
    expect(details.selections[0]).toMatchObject({
      colorName: 'Orange',
      amount: 10,
    });
  });
});
