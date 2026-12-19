import type {
  PurchaseStatus,
  UserPurchase,
  UserPurchaseSelection,
} from '../context/spinnerTypes';
import { getColorHex } from './colorHex';

export const formatInr = (amount: number): string =>
  `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

export const toMinorUnits = (value: number): number => Math.round(value * 100);

export const calculatePurchaseTotal = (
  assignments: Array<{ amount?: number | null }>,
): number =>
  assignments.reduce(
    (sum, assignment) => sum + toMinorUnits(Number(assignment.amount ?? 0)),
    0,
  ) / 100;

export const formatDateTime = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

export const PURCHASE_STATUS_LABELS: Record<PurchaseStatus, string> = {
  pending: 'Pending / Unpaid',
  paid: 'Paid',
  failed: 'Failed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

export const purchaseStatusLabel = (status: PurchaseStatus): string =>
  PURCHASE_STATUS_LABELS[status] ?? status;

export const purchaseStatusClassName = (status: PurchaseStatus): string => {
  if (status === 'paid') {
    return 'border-green-500/30 bg-green-500/10 text-green-400';
  }
  if (status === 'pending') {
    return 'border-yellow-500/30 bg-yellow-500/10 text-yellow-300';
  }
  return 'border-red-500/30 bg-red-500/10 text-red-300';
};

export interface PurchaseResultDetails {
  isWinner: boolean;
  winningColorName: string | null;
  winningColorHex: string;
  winningSelection: UserPurchaseSelection | null;
  winningPurchaseAmount: number | null;
  winningPrizeAmount: number | null;
  totalAmount: number;
  reference: string;
  status: PurchaseStatus;
  selections: UserPurchaseSelection[];
}

/**
 * Reads the server-provided purchase result for display. The 3× winning
 * prize is never recalculated in the browser; it comes from the stored
 * snapshot returned by the API.
 */
export const getPurchaseResultDetails = (
  purchase: UserPurchase,
): PurchaseResultDetails => {
  const winningSelection =
    purchase.selections.find((selection) => selection.isWinningResult) ??
    purchase.selections.find(
      (selection) =>
        purchase.winningColorId !== null &&
        selection.colorId === purchase.winningColorId,
    ) ??
    null;

  return {
    isWinner: purchase.isWinner,
    winningColorName:
      purchase.winningColor?.colorName ??
      winningSelection?.colorName ??
      null,
    winningColorHex:
      purchase.winningColor?.hexCode ??
      winningSelection?.colorHex ??
      getColorHex(purchase.winningColor),
    winningSelection,
    winningPurchaseAmount: winningSelection?.amount ?? null,
    winningPrizeAmount: purchase.winningPrizeAmount,
    totalAmount: purchase.totalAmount,
    reference: purchase.reference,
    status: purchase.status,
    selections: purchase.selections,
  };
};

export const createIdempotencyKey = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
};
