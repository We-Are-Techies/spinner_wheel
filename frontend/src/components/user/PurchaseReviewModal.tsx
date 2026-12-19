import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  CircleCheck,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { SpinnerColorAssignment } from '../../context/spinnerTypes';
import { getColorHex } from '../../utils/colorHex';
import { formatInr } from '../../utils/purchases';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { PurchaseStatusBadge } from './PurchaseStatusBadge';

interface PurchaseReviewModalProps {
  spinnerName: string;
  selectedAssignments: SpinnerColorAssignment[];
  total: number;
  error?: string;
  isSubmitting: boolean;
  canConfirm: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const assignmentLabel = (assignment: SpinnerColorAssignment): string =>
  assignment.color?.colorName ?? `Colour ${assignment.colorId}`;

export const PurchaseReviewModal: React.FC<PurchaseReviewModalProps> = ({
  spinnerName,
  selectedAssignments,
  total,
  error,
  isSubmitting,
  canConfirm,
  onConfirm,
  onClose,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, []);

  useEffect(() => {
    if (isSubmitting) {
      dialogRef.current?.focus();
    }
  }, [isSubmitting]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!isSubmitting) {
          event.preventDefault();
          onClose();
        }
        return;
      }

      if (event.key !== 'Tab') return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSubmitting, onClose]);

  const handleBackdropClick = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6">
      <div
        aria-hidden="true"
        onClick={handleBackdropClick}
        className="customer-modal-backdrop"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="customer-modal-panel max-w-lg"
      >
        <div className="relative shrink-0 border-b border-white/[0.07] px-5 py-5 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-300 text-white shadow-[0_12px_30px_-12px_rgba(217,70,239,0.9)]"
              >
                <Sparkles className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-violet-300/90">
                  One last look
                </p>
                <h2
                  id={titleId}
                  className="mt-0.5 text-xl font-black tracking-tight text-white"
                >
                  Review Purchase
                </h2>
                <p className="mt-0.5 truncate text-xs text-[#9891ae]">
                  {spinnerName}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close review modal"
              disabled={isSubmitting}
              onClick={handleClose}
              className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[#b4adc9] transition-colors hover:border-white/[0.16] hover:bg-white/[0.08] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#9c95b3]">
              Your colours
            </p>
            <ul className="mt-2.5 space-y-2">
              {selectedAssignments.map((assignment) => (
                <li
                  key={assignment.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2.5 text-[#e9e5f4]">
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/30 shadow-[0_0_12px_-2px_currentColor]"
                      style={{
                        backgroundColor: getColorHex(assignment.color),
                        color: getColorHex(assignment.color),
                      }}
                    />
                    <span className="truncate">
                      {assignmentLabel(assignment)}
                    </span>
                  </span>
                  <span className="shrink-0 font-black text-white">
                    {formatInr(Number(assignment.amount))}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-amber-300/20 bg-gradient-to-r from-violet-500/15 via-fuchsia-500/10 to-amber-300/10 px-4 py-4">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-amber-300/15 blur-2xl"
            />
            <div className="relative flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-200/80">
                  Total purchase
                </p>
                <p className="mt-1 text-xs text-[#a79fc0]">
                  {selectedAssignments.length}{' '}
                  {selectedAssignments.length === 1 ? 'colour' : 'colours'}{' '}
                  selected
                </p>
              </div>
              <p className="text-3xl font-black tracking-tight text-white">
                {formatInr(total)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-violet-400/15 bg-violet-400/[0.07] px-4 py-3.5">
            <span
              aria-hidden="true"
              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-300/10 text-amber-300"
            >
              <Trophy className="h-4 w-4" />
            </span>
            <p
              id={descriptionId}
              className="text-xs leading-relaxed text-[#c1b9d8]"
            >
              <span className="font-bold text-white">
                Winning prize = 3× the winning colour&apos;s purchase amount.
              </span>{' '}
              Only the prize is multiplied — your purchase total stays as
              shown.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
            <div>
              <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#9c95b3]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Payment
              </p>
              <p className="mt-0.5 text-[11px] text-[#918aa7]">
                No online payment is collected in this version.
              </p>
            </div>
            <PurchaseStatusBadge status="pending" />
          </div>

          {error && (
            <Alert variant="error" title="Purchase failed">
              {error}
            </Alert>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-white/[0.07] px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
          <Button
            variant="outline"
            className="customer-outline-btn h-11 px-5"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            className="customer-cta h-11 gap-2 px-5 font-bold"
            onClick={onConfirm}
            isLoading={isSubmitting}
            disabled={isSubmitting || !canConfirm}
          >
            <CircleCheck className="h-4 w-4" aria-hidden="true" />
            Confirm Purchase
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
