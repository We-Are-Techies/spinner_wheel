import React, { useCallback, useEffect, useState } from 'react';
import { Disc3, Sparkles, Trophy } from 'lucide-react';
import { UserLayout } from '../components/layout/UserLayout';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { SpinnerPurchaseCard } from '../components/user/SpinnerPurchaseCard';
import { useSpinners } from '../context/useSpinners';
import type { Spinner, UserPurchase } from '../context/spinnerTypes';
import { getThrownErrorMessage } from '../components/auth/authErrors';
import { createIdempotencyKey } from '../utils/purchases';

interface ConfirmationState {
  spinnerId: number;
  idempotencyKey: string;
}

const removeKey = <T,>(
  record: Record<number, T>,
  id: number,
): Record<number, T> => {
  if (!(id in record)) return record;
  const next = { ...record };
  delete next[id];
  return next;
};

const SpinPage: React.FC = () => {
  const { fetchSpinners, createPurchase } = useSpinners();

  const [availableSpinners, setAvailableSpinners] = useState<Spinner[]>([]);
  const [isLoadingSpinners, setIsLoadingSpinners] = useState(true);
  const [spinnersError, setSpinnersError] = useState('');

  const [selections, setSelections] = useState<Record<number, number[]>>({});
  const [confirmation, setConfirmation] =
    useState<ConfirmationState | null>(null);
  const [results, setResults] = useState<Record<number, UserPurchase>>({});
  const [spinKeys, setSpinKeys] = useState<Record<number, number>>({});
  const [submittingId, setSubmittingId] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<number, string>>({});

  const loadSpinners = useCallback(async () => {
    try {
      const data = await fetchSpinners();
      setAvailableSpinners(data);
      setSpinnersError('');
    } catch (error) {
      setSpinnersError(
        getThrownErrorMessage(error, 'Failed to load spinners.'),
      );
    } finally {
      setIsLoadingSpinners(false);
    }
  }, [fetchSpinners]);

  useEffect(() => {
    void loadSpinners();
  }, [loadSpinners]);

  const retrySpinners = () => {
    setIsLoadingSpinners(true);
    setSpinnersError('');
    void loadSpinners();
  };

  const handleToggleSelect = (spinnerId: number, colorId: number) => {
    if (results[spinnerId] || submittingId === spinnerId) return;
    if (confirmation?.spinnerId === spinnerId) return;
    setSelections((prev) => {
      const current = prev[spinnerId] ?? [];
      const next = current.includes(colorId)
        ? current.filter((id) => id !== colorId)
        : [...current, colorId];
      return next.length === 0
        ? removeKey(prev, spinnerId)
        : { ...prev, [spinnerId]: next };
    });
  };

  const startConfirmation = (spinnerId: number) => {
    if ((selections[spinnerId] ?? []).length === 0) return;
    setErrors((prev) => removeKey(prev, spinnerId));
    setConfirmation({ spinnerId, idempotencyKey: createIdempotencyKey() });
  };

  const cancelConfirmation = () => setConfirmation(null);

  const confirmPurchase = async (spinner: Spinner) => {
    if (
      !confirmation ||
      confirmation.spinnerId !== spinner.id ||
      submittingId !== null
    ) {
      return;
    }

    setSubmittingId(spinner.id);
    setErrors((prev) => removeKey(prev, spinner.id));
    try {
      const purchase = await createPurchase({
        spinnerId: spinner.id,
        selectedColorIds: selections[spinner.id] ?? [],
        idempotencyKey: confirmation.idempotencyKey,
      });
      setResults((prev) => ({ ...prev, [spinner.id]: purchase }));
      setSpinKeys((prev) => ({
        ...prev,
        [spinner.id]: (prev[spinner.id] ?? 0) + 1,
      }));
      setConfirmation(null);
    } catch (error) {
      setErrors((prev) => ({
        ...prev,
        [spinner.id]: getThrownErrorMessage(
          error,
          'Failed to complete your purchase.',
        ),
      }));
    } finally {
      setSubmittingId(null);
    }
  };

  const resetSpinner = (spinnerId: number) => {
    setSelections((prev) => removeKey(prev, spinnerId));
    setResults((prev) => removeKey(prev, spinnerId));
    setErrors((prev) => removeKey(prev, spinnerId));
    setConfirmation((prev) => (prev?.spinnerId === spinnerId ? null : prev));
  };

  return (
    <UserLayout>
      <div className="space-y-8 sm:space-y-10">
        <section className="customer-rise flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.22em] text-amber-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Pick. Confirm. Spin.
            </span>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
              Pick a colour.{' '}
              <span className="customer-gradient-text">Spin your luck.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#b7b0cc] sm:text-base">
              Choose the colours you like, confirm your purchase, and watch the
              wheel reveal the winning colour. A winning spin pays 3× that
              colour&apos;s purchase amount.
            </p>
          </div>

          <div className="customer-prize-callout shrink-0 self-start lg:self-auto">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-300/10 text-amber-300 shadow-[0_0_28px_-8px_rgba(251,191,36,0.8)]">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-200/80">
                Winning prize
              </p>
              <p className="mt-0.5 text-sm font-black text-white">
                3× your colour&apos;s amount
              </p>
            </div>
          </div>
        </section>

        <section
          id="available-spinners"
          aria-labelledby="available-spinners-heading"
          className="scroll-mt-24 space-y-5"
        >
          <div className="flex items-center gap-3">
            <h2
              id="available-spinners-heading"
              className="text-lg font-black tracking-tight text-white sm:text-xl"
            >
              Available Spinners
            </h2>
            <span
              aria-hidden="true"
              className="h-px flex-1 bg-gradient-to-r from-white/15 via-white/5 to-transparent"
            />
          </div>

          {spinnersError && (
            <Alert
              variant="error"
              title="Could not load spinners"
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={retrySpinners}
                  className="customer-outline-btn"
                >
                  Retry
                </Button>
              }
            >
              {spinnersError}
            </Alert>
          )}

          {isLoadingSpinners ? (
            <div
              className="grid grid-cols-1 gap-7 xl:grid-cols-2"
              aria-busy="true"
            >
              <span className="sr-only">Loading spinners…</span>
              {[0, 1].map((item) => (
                <div
                  key={item}
                  className="customer-card h-[680px] animate-pulse p-6 motion-reduce:animate-none"
                >
                  <div className="h-3 w-24 rounded-full bg-white/10" />
                  <div className="mt-3 h-7 w-48 rounded-lg bg-white/10" />
                  <div className="mt-3 h-3 w-40 rounded-full bg-white/[0.06]" />
                  <div className="mx-auto mt-8 aspect-square w-full max-w-[320px] rounded-full bg-white/[0.06]" />
                  <div className="mt-8 grid grid-cols-2 gap-2.5">
                    {[0, 1, 2, 3].map((row) => (
                      <div
                        key={row}
                        className="h-12 rounded-2xl bg-white/[0.05]"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : spinnersError ? null : availableSpinners.length === 0 ? (
            <EmptyState
              className="customer-empty"
              icon={<Disc3 className="h-5 w-5" />}
              title="No spinners available"
              description="The wheels are resting right now. Please check back shortly for the next spin."
            />
          ) : (
            <div
              className={`grid grid-cols-1 gap-7 ${
                availableSpinners.length > 1
                  ? 'xl:grid-cols-2'
                  : 'mx-auto max-w-3xl'
              }`}
            >
              {availableSpinners.map((spinner) => (
                <SpinnerPurchaseCard
                  key={spinner.id}
                  spinner={spinner}
                  selectedColorIds={selections[spinner.id] ?? []}
                  result={results[spinner.id]}
                  isConfirming={confirmation?.spinnerId === spinner.id}
                  isSubmitting={submittingId === spinner.id}
                  isAnySubmitting={
                    submittingId !== null || Object.keys(results).length > 0
                  }
                  error={errors[spinner.id]}
                  spinKey={spinKeys[spinner.id] ?? 0}
                  onToggleSelect={(colorId) =>
                    handleToggleSelect(spinner.id, colorId)
                  }
                  onStartConfirmation={() => startConfirmation(spinner.id)}
                  onCancelConfirmation={cancelConfirmation}
                  onConfirmPurchase={() => void confirmPurchase(spinner)}
                  onReset={() => resetSpinner(spinner.id)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </UserLayout>
  );
};

export default SpinPage;
