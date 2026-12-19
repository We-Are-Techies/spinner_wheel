import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock3, Receipt, Sparkles } from 'lucide-react';
import { UserLayout } from '../components/layout/UserLayout';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { PurchaseHistoryView } from '../components/user/PurchaseHistoryView';
import { useSpinners } from '../context/useSpinners';
import type { UserPurchase } from '../context/spinnerTypes';
import { getThrownErrorMessage } from '../components/auth/authErrors';

export const PurchaseHistory: React.FC = () => {
  const { fetchMyPurchases } = useSpinners();
  const [purchases, setPurchases] = useState<UserPurchase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadPurchases = useCallback(
    (): Promise<void> =>
      fetchMyPurchases()
        .then((data) => {
          setPurchases(data);
          setLoadError('');
        })
        .catch((error: unknown) => {
          setLoadError(
            getThrownErrorMessage(error, 'Failed to load your purchases.'),
          );
        })
        .finally(() => {
          setIsLoading(false);
        }),
    [fetchMyPurchases],
  );

  useEffect(() => {
    void loadPurchases();
  }, [loadPurchases]);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError('');
    void loadPurchases();
  };

  return (
    <UserLayout>
      <div className="space-y-7 sm:space-y-9">
        <section className="customer-rise flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.22em] text-violet-200">
              <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
              Your activity
            </span>
            <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
              Purchase{' '}
              <span className="customer-gradient-text">history</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#b7b0cc] sm:text-base">
              Revisit every wheel you played, the colours you picked, and how
              each spin landed.
            </p>
          </div>

          <Link
            to="/spin-page"
            className="customer-cta inline-flex h-11 shrink-0 items-center justify-center gap-2 self-start px-5 text-sm sm:self-auto"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Play now
          </Link>
        </section>

        {loadError && (
          <Alert
            variant="error"
            title="Could not load your purchases"
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={handleRetry}
                className="customer-outline-btn"
              >
                Retry
              </Button>
            }
          >
            {loadError}
          </Alert>
        )}

        {isLoading ? (
          <div
            className="grid grid-cols-1 gap-4 lg:grid-cols-2"
            aria-busy="true"
          >
            <span className="sr-only">Loading your purchases…</span>
            {[0, 1].map((item) => (
              <div
                key={item}
                className="customer-card animate-pulse p-5 motion-reduce:animate-none sm:p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="h-5 w-36 rounded-lg bg-white/10" />
                  <div className="h-7 w-28 rounded-full bg-white/[0.07]" />
                </div>
                <div className="mt-4 h-6 w-48 rounded-lg bg-white/10" />
                <div className="mt-2 h-3 w-40 rounded-full bg-white/[0.06]" />
                <div className="mt-6 grid grid-cols-2 gap-2">
                  <div className="h-10 rounded-xl bg-white/[0.05]" />
                  <div className="h-10 rounded-xl bg-white/[0.05]" />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="h-20 rounded-2xl bg-white/[0.06]" />
                  <div className="h-20 rounded-2xl bg-white/[0.06]" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? null : purchases.length === 0 ? (
          <EmptyState
            className="customer-empty"
            icon={<Receipt className="h-5 w-5" />}
            title="No purchases yet"
            description="Your confirmed spins, selected colours, winning results, and payment status will appear here."
            action={
              <Link
                to="/spin-page"
                className="customer-cta inline-flex h-11 items-center justify-center gap-2 px-5 text-sm"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Browse spinners
              </Link>
            }
          />
        ) : (
          <PurchaseHistoryView purchases={purchases} />
        )}

        <div className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-4 py-3.5 text-[11px] leading-relaxed text-[#8f88a8]">
          <Clock3
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
            aria-hidden="true"
          />
          <p>
            Winning colour is set by the administrator. Payment is not
            collected online in this version, so purchases remain{' '}
            <span className="font-bold text-amber-200">
              Pending / Unpaid
            </span>
            .
          </p>
        </div>
      </div>
    </UserLayout>
  );
};

export default PurchaseHistory;
