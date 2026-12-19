import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import { useReducedMotion } from 'framer-motion';
import {
  CircleX,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { UserPurchase } from '../../context/spinnerTypes';
import {
  formatInr,
  getPurchaseResultDetails,
} from '../../utils/purchases';
import { Button } from '../ui/Button';
import { PurchaseStatusBadge } from './PurchaseStatusBadge';

interface PurchaseResultDialogProps {
  result: UserPurchase;
  onClose: () => void;
}

interface PurchaseResultModalProps extends PurchaseResultDialogProps {
  revealDelayMs?: number;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const PurchaseReferenceAndStatus: React.FC<{
  reference: string;
  status: UserPurchase['status'];
}> = ({ reference, status }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3">
    <div className="min-w-0">
      <dt className="text-[10px] font-black uppercase tracking-[0.18em] text-[#948daa]">
        Purchase reference
      </dt>
      <dd className="mt-0.5 truncate font-mono text-xs font-bold text-[#e8e3f5] sm:text-sm">
        {reference}
      </dd>
    </div>
    <div className="text-left sm:text-right">
      <dt className="text-[10px] font-black uppercase tracking-[0.18em] text-[#948daa]">
        Payment status
      </dt>
      <dd className="mt-1">
        <PurchaseStatusBadge status={status} />
      </dd>
    </div>
  </div>
);

const PurchaseResultDialog: React.FC<PurchaseResultDialogProps> = ({
  result,
  onClose,
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const details = getPurchaseResultDetails(result);
  const isWinner = details.isWinner;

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
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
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
  }, [onClose]);

  useEffect(() => {
    if (!isWinner || prefersReducedMotion) {
      confetti.reset();
      return;
    }

    const colors = [details.winningColorHex, '#FFD700', '#FFFFFF'];
    confetti({
      particleCount: 120,
      spread: 85,
      startVelocity: 42,
      origin: { y: 0.58 },
      colors,
      zIndex: 120,
      disableForReducedMotion: true,
    });

    const sideBurstTimer = window.setTimeout(() => {
      confetti({
        particleCount: 45,
        angle: 65,
        spread: 60,
        origin: { x: 0, y: 0.68 },
        colors,
        zIndex: 120,
        disableForReducedMotion: true,
      });
      confetti({
        particleCount: 45,
        angle: 115,
        spread: 60,
        origin: { x: 1, y: 0.68 },
        colors,
        zIndex: 120,
        disableForReducedMotion: true,
      });
    }, 180);

    return () => {
      window.clearTimeout(sideBurstTimer);
      confetti.reset();
    };
  }, [details.winningColorHex, isWinner, prefersReducedMotion]);

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="customer-modal-backdrop"
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className={`customer-modal-panel max-w-[27rem] ${
          isWinner
            ? 'customer-modal-panel--win'
            : 'customer-modal-panel--lose'
        }`}
      >
        <button
          type="button"
          aria-label="Close result modal"
          onClick={onClose}
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-[#b4adc9] transition-colors hover:border-white/[0.16] hover:bg-white/[0.09] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {isWinner ? (
          <>
            <div className="relative shrink-0 overflow-hidden px-5 pb-3 pt-7 text-center sm:px-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
              >
                <div
                  className="absolute left-1/2 top-6 h-64 w-64 -translate-x-1/2 -translate-y-1/3 rounded-full opacity-40 blur-3xl"
                  style={{
                    background: `radial-gradient(circle, ${details.winningColorHex} 0%, rgba(250, 204, 21, 0.35) 45%, transparent 72%)`,
                  }}
                />
                <div className="absolute -left-16 top-10 h-40 w-40 rounded-full bg-fuchsia-500/20 blur-3xl" />
                <div className="absolute -right-16 top-16 h-40 w-40 rounded-full bg-amber-400/20 blur-3xl" />
              </div>

              <div className="relative">
                <div className="relative mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-300/50 bg-gradient-to-br from-amber-300/25 via-amber-400/10 to-transparent shadow-[0_0_50px_-4px_rgba(250,204,21,0.45)]">
                  <span
                    aria-hidden="true"
                    className="absolute -inset-2.5 rounded-full border border-amber-300/20 motion-safe:animate-ping motion-reduce:hidden"
                  />
                  <Trophy
                    aria-hidden="true"
                    className="relative h-10 w-10 text-amber-300 drop-shadow-[0_0_14px_rgba(251,191,36,0.55)]"
                  />
                  <Sparkles
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 h-5 w-5 text-amber-200"
                  />
                </div>

                <p className="mt-4 text-[10px] font-black uppercase tracking-[0.26em] text-amber-200/80">
                  Lucky spin
                </p>
                <h2
                  id={titleId}
                  className="customer-gradient-text mt-1 text-3xl font-black tracking-tight sm:text-[2.1rem]"
                >
                  Congratulations!
                </h2>
                <p
                  id={descriptionId}
                  className="mt-1.5 text-sm text-[#c7c0db]"
                >
                  The wheel landed on your winning colour.
                </p>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-7">
              <dl className="space-y-3">
                <div className="rounded-2xl border border-white/[0.09] bg-white/[0.04] px-4 py-3.5">
                  <dt className="text-[10px] font-black uppercase tracking-[0.18em] text-[#948daa]">
                    Winning colour
                  </dt>
                  <dd className="mt-1.5 flex items-center gap-2.5 text-base font-black text-white">
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 rounded-full border border-white/25 shadow-[0_0_14px_-1px_currentColor]"
                      style={{
                        backgroundColor: details.winningColorHex,
                        color: details.winningColorHex,
                      }}
                    />
                    <span className="truncate">
                      {details.winningColorName ?? '—'}
                    </span>
                  </dd>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="rounded-2xl border border-white/[0.09] bg-white/[0.04] px-3.5 py-3">
                    <dt className="text-[9px] font-black uppercase leading-4 tracking-[0.16em] text-[#948daa]">
                      Purchase amount
                    </dt>
                    <dd className="mt-1 text-xl font-black text-white">
                      {details.winningPurchaseAmount === null
                        ? '—'
                        : formatInr(details.winningPurchaseAmount)}
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-amber-300/25 bg-amber-300/[0.08] px-3.5 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <dt className="text-[9px] font-black uppercase leading-4 tracking-[0.16em] text-amber-200/80">
                      Winning prize (3×)
                    </dt>
                    <dd className="mt-1 text-xl font-black text-amber-300">
                      {details.winningPrizeAmount === null
                        ? '—'
                        : formatInr(details.winningPrizeAmount)}
                    </dd>
                  </div>
                </div>

                <PurchaseReferenceAndStatus
                  reference={details.reference}
                  status={details.status}
                />
              </dl>
            </div>
          </>
        ) : (
          <>
            <div className="relative shrink-0 overflow-hidden px-5 pb-3 pt-7 text-center sm:px-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(167,139,250,0.16),transparent_66%)]"
              />
              <div className="relative">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.045]">
                  <CircleX
                    aria-hidden="true"
                    className="h-8 w-8 text-[#a79fc0]"
                  />
                </div>
                <p className="mt-3.5 text-[10px] font-black uppercase tracking-[0.24em] text-[#8f88a8]">
                  Spin result
                </p>
                <h2
                  id={titleId}
                  className="mt-1 text-2xl font-black tracking-tight text-white"
                >
                  Not a winner this time
                </h2>
                <p
                  id={descriptionId}
                  className="mt-1.5 text-sm text-[#aaa3c0]"
                >
                  The wheel didn&apos;t land on one of your selected colours.
                </p>
              </div>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 pb-5 sm:px-7">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#948daa]">
                  Your selected colours
                </p>
                <ul className="mt-2.5 space-y-2">
                  {details.selections.map((selection) => (
                    <li
                      key={selection.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-3.5 py-3 text-sm"
                    >
                      <span className="flex min-w-0 items-center gap-2.5 text-[#e9e5f4]">
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                          style={{
                            backgroundColor: selection.colorHex ?? '#9CA3AF',
                          }}
                        />
                        <span className="truncate">
                          {selection.colorName ??
                            `Colour ${selection.colorId}`}
                        </span>
                      </span>
                      <span className="shrink-0 font-black text-white">
                        {formatInr(selection.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <dl className="space-y-2.5">
                <div className="flex items-end justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3">
                  <dt className="text-sm text-[#aaa3c0]">Total purchase</dt>
                  <dd className="text-xl font-black text-white">
                    {formatInr(details.totalAmount)}
                  </dd>
                </div>
                <PurchaseReferenceAndStatus
                  reference={details.reference}
                  status={details.status}
                />
              </dl>
            </div>
          </>
        )}

        <div className="shrink-0 border-t border-white/[0.07] px-5 py-4 sm:px-7">
          <Button
            className={`h-11 w-full font-bold ${
              isWinner ? 'customer-cta' : 'customer-outline-btn'
            }`}
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

/**
 * Waits for the wheel spin to finish before revealing the server result so
 * the customer sees the actual rotation land on the winning segment.
 */
export const PurchaseResultModal: React.FC<PurchaseResultModalProps> = ({
  result,
  onClose,
  revealDelayMs = 0,
}) => {
  const [isReady, setIsReady] = useState(revealDelayMs <= 0);

  useEffect(() => {
    if (revealDelayMs <= 0) return;
    const timer = window.setTimeout(() => setIsReady(true), revealDelayMs);
    return () => window.clearTimeout(timer);
  }, [revealDelayMs]);

  if (!isReady) return null;

  return <PurchaseResultDialog result={result} onClose={onClose} />;
};
