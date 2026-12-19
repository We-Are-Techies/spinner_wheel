import React, { useId, useMemo } from 'react';
import {
  CalendarDays,
  Check,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { SPIN_DURATION_MS, SpinnerWheel } from '../SpinnerWheel';
import { Alert } from '../ui/Alert';
import { Button } from '../ui/Button';
import { PurchaseResultModal } from './PurchaseResultModal';
import { PurchaseReviewModal } from './PurchaseReviewModal';
import type {
  Spinner,
  SpinnerColorAssignment,
  UserPurchase,
} from '../../context/spinnerTypes';
import { getColorHex } from '../../utils/colorHex';
import { calculatePurchaseTotal, formatInr } from '../../utils/purchases';
import { formatSpinnerSchedule } from '../../utils/spinnerSchedule';

const sortedAssignments = (spinner: Spinner): SpinnerColorAssignment[] =>
  [...spinner.colorAssignments].sort(
    (first, second) => first.position - second.position,
  );

const assignmentLabel = (assignment: SpinnerColorAssignment): string =>
  assignment.color?.colorName ?? `Colour ${assignment.colorId}`;

interface SpinnerPurchaseCardProps {
  spinner: Spinner;
  selectedColorIds: number[];
  result?: UserPurchase;
  isConfirming: boolean;
  isSubmitting: boolean;
  isAnySubmitting: boolean;
  error?: string;
  spinKey: number;
  onToggleSelect: (colorId: number) => void;
  onStartConfirmation: () => void;
  onCancelConfirmation: () => void;
  onConfirmPurchase: () => void;
  onReset: () => void;
}

export const SpinnerPurchaseCard: React.FC<SpinnerPurchaseCardProps> = ({
  spinner,
  selectedColorIds,
  result,
  isConfirming,
  isSubmitting,
  isAnySubmitting,
  error,
  spinKey,
  onToggleSelect,
  onStartConfirmation,
  onCancelConfirmation,
  onConfirmPurchase,
  onReset,
}) => {
  const colorGroupLabelId = useId();
  const assignments = useMemo(() => sortedAssignments(spinner), [spinner]);
  const selectedIds = useMemo(() => new Set(selectedColorIds), [selectedColorIds]);
  const selectedAssignments = useMemo(
    () => assignments.filter((assignment) => selectedIds.has(assignment.colorId)),
    [assignments, selectedIds],
  );
  const schedule = useMemo(() => formatSpinnerSchedule(spinner), [spinner]);

  const total = calculatePurchaseTotal(selectedAssignments);
  const isConfigured = assignments.length === 7;
  const isAvailable = spinner.activeStatus;
  const canPurchase = isConfigured && isAvailable;
  const selectionDisabled =
    !canPurchase || Boolean(result) || isSubmitting || isConfirming;
  const reviewDisabled =
    !canPurchase ||
    selectedAssignments.length === 0 ||
    total <= 0 ||
    isAnySubmitting ||
    isConfirming;
  const canConfirm =
    canPurchase && selectedAssignments.length > 0 && total > 0;

  const winnerIndex = result
    ? assignments.findIndex(
        (assignment) => assignment.colorId === result.winningColorId,
      )
    : -1;
  const selectedIndices = assignments
    .map((assignment, index) =>
      selectedIds.has(assignment.colorId) ? index : -1,
    )
    .filter((index) => index >= 0);

  const purchaseHint = !canPurchase
    ? null
    : selectedAssignments.length === 0
      ? null
      : total <= 0
        ? 'No payable amount selected.'
        : isAnySubmitting
          ? 'Another purchase is in progress.'
          : null;

  return (
    <>
      <article className="customer-card customer-rise flex flex-col overflow-hidden">
        <header className="border-b border-white/[0.07] px-5 pb-5 pt-6 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-violet-300/90">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.9)]"
                />
                Lucky wheel
              </p>
              <h3 className="mt-1.5 truncate text-2xl font-black tracking-tight text-white">
                {spinner.spinnerName}
              </h3>
              <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-[#a7a0bd]">
                <CalendarDays
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300"
                  aria-hidden="true"
                />
                <span>{schedule}</span>
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold ${
                isAvailable
                  ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
                  : 'border-rose-400/25 bg-rose-400/10 text-rose-300'
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  isAvailable ? 'bg-emerald-300' : 'bg-rose-300'
                }`}
              />
              {isAvailable ? 'Available' : 'Unavailable'}
            </span>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-5 sm:p-6">
          {!isConfigured ? (
            <Alert variant="warning" title="Unavailable">
              This wheel needs seven configured colours before it can be played.
            </Alert>
          ) : (
            <>
              {!isAvailable && (
                <Alert variant="warning" title="Wheel paused">
                  This spinner is currently inactive. Please check back later.
                </Alert>
              )}

              <div className="customer-wheel-stage">
                <SpinnerWheel
                  size={400}
                  colors={assignments.map((assignment) =>
                    getColorHex(assignment.color),
                  )}
                  segmentLabels={assignments.map(assignmentLabel)}
                  winnerIndex={winnerIndex >= 0 ? winnerIndex : null}
                  spinKey={spinKey}
                  selectedIndices={selectedIndices}
                  onToggleSelect={(wheelIndex) => {
                    const assignment = assignments[wheelIndex];
                    if (assignment) {
                      onToggleSelect(assignment.colorId);
                    }
                  }}
                  disabled={selectionDisabled}
                />
              </div>

              <div role="group" aria-labelledby={colorGroupLabelId}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h4
                    id={colorGroupLabelId}
                    className="text-[10px] font-black uppercase tracking-[0.22em] text-[#a79fc0]"
                  >
                    Choose your colours
                  </h4>
                  <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 text-[11px] font-bold text-[#d5cfe4]">
                    {selectedAssignments.length} of 7 selected
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {assignments.map((assignment) => {
                    const colorHex = getColorHex(assignment.color);
                    const isSelected = selectedIds.has(assignment.colorId);
                    const isWinningSegment =
                      result?.winningColorId !== null &&
                      result?.winningColorId === assignment.colorId;

                    return (
                      <button
                        key={assignment.id}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={selectionDisabled}
                        onClick={() => onToggleSelect(assignment.colorId)}
                        style={
                          { '--option-color': colorHex } as React.CSSProperties
                        }
                        className={`customer-color-option flex min-w-0 items-center justify-between gap-3 px-3.5 py-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0b1a] ${
                          isWinningSegment
                            ? 'is-winning'
                            : isSelected
                              ? 'is-selected'
                              : ''
                        } ${
                          result
                            ? 'cursor-default'
                            : 'disabled:cursor-not-allowed disabled:opacity-50'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/30 shadow-[0_0_16px_-4px_var(--option-color)]"
                            style={{ backgroundColor: colorHex }}
                          >
                            <span className="h-2 w-2 rounded-full bg-white/25" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-white">
                              {assignmentLabel(assignment)}
                            </span>
                            {isWinningSegment && (
                              <span className="mt-0.5 block text-[9px] font-black uppercase tracking-[0.16em] text-emerald-300">
                                {result?.isWinner
                                  ? 'Your winning pick'
                                  : 'Winning colour'}
                              </span>
                            )}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-black text-white">
                            {formatInr(Number(assignment.amount))}
                          </span>
                          {isSelected ? (
                            <span
                              aria-hidden="true"
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-300 text-[#1a102d] shadow-[0_0_14px_-2px_rgba(252,211,77,0.9)]"
                            >
                              <Check className="h-3 w-3" strokeWidth={4} />
                            </span>
                          ) : (
                            <span
                              aria-hidden="true"
                              className="h-5 w-5 rounded-full border border-white/15"
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-auto rounded-[1.4rem] border border-white/[0.09] bg-[#090814]/80 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:p-5">
                <div className="flex items-end justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#9991b2]">
                      Total purchase amount
                    </p>
                    <p className="mt-1 text-3xl font-black tracking-tight text-white sm:text-[2rem]">
                      {formatInr(total)}
                    </p>
                    <p className="mt-1 text-xs text-[#8f88a8]">
                      {selectedAssignments.length === 0
                        ? 'Pick at least one colour to start'
                        : `${selectedAssignments.length} ${
                            selectedAssignments.length === 1
                              ? 'colour'
                              : 'colours'
                          } selected · A winning spin pays 3×`}
                    </p>
                  </div>

                  {selectedAssignments.length > 0 && (
                    <div
                      aria-hidden="true"
                      className="hidden shrink-0 items-center gap-1.5 sm:flex"
                    >
                      {selectedAssignments.slice(0, 4).map((assignment) => (
                        <span
                          key={assignment.id}
                          className="h-5 w-5 rounded-full border border-white/25 shadow-[0_0_12px_-3px_rgba(255,255,255,0.35)]"
                          style={{
                            backgroundColor: getColorHex(assignment.color),
                          }}
                        />
                      ))}
                      {selectedAssignments.length > 4 && (
                        <span className="text-[11px] font-bold text-[#aaa3c0]">
                          +{selectedAssignments.length - 4}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {result ? (
                  <div
                    role="status"
                    className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-amber-300/20 bg-amber-300/10 px-4 py-3.5 text-sm font-bold text-amber-100"
                  >
                    <Loader2
                      className="h-4 w-4 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                    Spinning your wheel…
                  </div>
                ) : (
                  <Button
                    className="customer-cta mt-4 h-12 w-full gap-2 px-5 text-[15px]"
                    onClick={onStartConfirmation}
                    disabled={reviewDisabled}
                  >
                    <Sparkles
                      className="h-4 w-4"
                      aria-hidden="true"
                    />{' '}
                    Review Purchase
                  </Button>
                )}

                {!result && purchaseHint && (
                  <p className="mt-2 text-center text-[11px] text-[#8f88a8]">
                    {purchaseHint}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </article>

      {isConfirming && (
        <PurchaseReviewModal
          spinnerName={spinner.spinnerName}
          selectedAssignments={selectedAssignments}
          total={total}
          error={error}
          isSubmitting={isSubmitting}
          canConfirm={canConfirm}
          onConfirm={onConfirmPurchase}
          onClose={onCancelConfirmation}
        />
      )}

      {result && (
        <PurchaseResultModal
          result={result}
          revealDelayMs={SPIN_DURATION_MS}
          onClose={onReset}
        />
      )}
    </>
  );
};
