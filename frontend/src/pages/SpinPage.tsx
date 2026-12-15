import React, { useEffect, useMemo, useState } from 'react';
import { SpinnerWheel } from '../components/SpinnerWheel';
import { ArrowLeft, Info, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useSpinners } from '../context/useSpinners';
import { useAuth } from '../context/useAuth';
import type {
  BulkSpinResult,
  Spinner,
  SpinnerColorAssignment,
} from '../context/spinnerTypes';
import { getThrownErrorMessage } from '../components/auth/authErrors';
import { getColorHex } from '../utils/colorHex';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';

const formatMoney = (amount: number): string =>
  `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const sortedAssignments = (spinner: Spinner): SpinnerColorAssignment[] =>
  [...spinner.colorAssignments].sort((a, b) => a.position - b.position);

const assignmentHex = (assignment: SpinnerColorAssignment): string =>
  getColorHex(assignment.color);

const SpinPage: React.FC = () => {
  const navigate = useNavigate();
  const { spinners, fetchSpinners, recordBulkSpins } = useSpinners();
  const { logout } = useAuth();

  const [selections, setSelections] = useState<Record<number, number[]>>({});
  const [results, setResults] = useState<BulkSpinResult | null>(null);
  const [spinKey, setSpinKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        await fetchSpinners();
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            getThrownErrorMessage(error, 'Failed to load spinners.'),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [fetchSpinners]);

  const resultBySpinnerId = useMemo(() => {
    const map = new Map<number, BulkSpinResult['results'][number]>();
    results?.results.forEach((result) => map.set(result.spinnerId, result));
    return map;
  }, [results]);

  const handleToggleSelect = (spinnerId: number, colorId: number) => {
    if (results || isSubmitting) return;
    setSelections((prev) => {
      const current = prev[spinnerId] ?? [];
      const next = current.includes(colorId)
        ? current.filter((id) => id !== colorId)
        : [...current, colorId];
      const updated = { ...prev };
      if (next.length === 0) {
        delete updated[spinnerId];
      } else {
        updated[spinnerId] = next;
      }
      return updated;
    });
  };

  const getSelectedAssignments = (
    spinner: Spinner,
  ): SpinnerColorAssignment[] => {
    const selectedIds = new Set(selections[spinner.id] ?? []);
    return sortedAssignments(spinner).filter((assignment) =>
      selectedIds.has(assignment.colorId),
    );
  };

  const getSpinnerTotal = (spinner: Spinner): number =>
    getSelectedAssignments(spinner).reduce(
      (sum, assignment) => sum + Number(assignment.amount),
      0,
    );

  const totalSelectedColors = Object.values(selections).reduce(
    (sum, arr) => sum + arr.length,
    0,
  );
  const grandTotal = spinners.reduce(
    (sum, spinner) => sum + getSpinnerTotal(spinner),
    0,
  );

  const handleSpin = async () => {
    if (totalSelectedColors === 0 || isSubmitting) return;
    setSubmitError('');
    setIsSubmitting(true);

    try {
      const bulkSelections = Object.entries(selections)
        .filter(([, colorIds]) => colorIds.length > 0)
        .map(([spinnerId, selectedColorIds]) => ({
          spinnerId: Number(spinnerId),
          selectedColorIds,
        }));
      const bulkResult = await recordBulkSpins(bulkSelections);
      setResults(bulkResult);
      setSpinKey((key) => key + 1);

      if (bulkResult.results.some((result) => result.isWinner)) {
        confetti({
          particleCount: 180,
          spread: 100,
          origin: { y: 0.5 },
          colors: ['#aa3bff', '#c084fc', '#ffd700', '#4CD964', '#FF3B30', '#007AFF'],
        });
      }
    } catch (error) {
      setSubmitError(
        getThrownErrorMessage(error, 'Failed to record your spins.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewSpins = () => {
    setSelections({});
    setResults(null);
    setSubmitError('');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        Loading spinners…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0b0c10] text-foreground p-6 md:p-12 font-sans overflow-x-hidden pb-48">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-start justify-between mb-12 gap-6">
          <div>
            <Button
              variant="ghost"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="mb-4 -ml-2 text-gray-500 hover:text-primary transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" /> Logout
            </Button>
            <h1 className="text-5xl font-black tracking-tight text-gray-900 dark:text-white uppercase italic">
              Spin <span className="text-primary">&amp;</span> Win
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">
              Pick the colors you want to play, then spin. The winning color
              is drawn by the server for every spinner.
            </p>
          </div>

          <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl p-5 rounded-[2rem] shadow-2xl border border-white/5 flex items-center gap-4 max-w-sm">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <Info className="w-6 h-6" />
            </div>
            <p className="text-sm text-gray-400">
              Each color has its own prize amount. If you select the winning
              color, you win that color&apos;s amount.
            </p>
          </div>
        </div>

        {loadError && (
          <div className="mb-8 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-red-400 flex items-center justify-between gap-4">
            <span>{loadError}</span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setLoadError('');
                setIsLoading(true);
                void fetchSpinners()
                  .catch((error: unknown) =>
                    setLoadError(
                      getThrownErrorMessage(error, 'Failed to load spinners.'),
                    ),
                  )
                  .finally(() => setIsLoading(false));
              }}
            >
              Retry
            </Button>
          </div>
        )}

        {submitError && (
          <div className="mb-8 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-red-400">
            {submitError}
          </div>
        )}

        {!loadError && spinners.length === 0 && (
          <div className="rounded-3xl border border-white/10 bg-gray-900/50 p-12 text-center text-gray-400">
            No active spinners are available right now. Please check back
            later.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-start justify-items-center">
          {spinners.map((spinner, idx) => {
            const assignments = sortedAssignments(spinner);
            const selectedIds = new Set(selections[spinner.id] ?? []);
            const selectedIndices = assignments
              .map((assignment, index) =>
                selectedIds.has(assignment.colorId) ? index : -1,
              )
              .filter((index) => index >= 0);
            const selectedAssignments = getSelectedAssignments(spinner);
            const spinnerResult = resultBySpinnerId.get(spinner.id);
            const winnerIndex = spinnerResult
              ? assignments.findIndex(
                  (assignment) =>
                    assignment.colorId === spinnerResult.winningColorId,
                )
              : null;

            return (
              <motion.div
                key={spinner.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * idx }}
                className="w-full flex flex-col items-center"
              >
                <div className="mb-8 text-center">
                  <h2 className="text-2xl font-black text-white uppercase tracking-widest">
                    {spinner.spinnerName}
                  </h2>
                  {spinner.totalAmount !== null && (
                    <p className="text-primary font-bold text-xl mt-1">
                      Prize pool {formatMoney(Number(spinner.totalAmount))}
                    </p>
                  )}
                  {(spinner.startDate || spinner.endDate) && (
                    <p className="text-gray-500 text-sm mt-1">
                      {spinner.startDate ?? 'Any start'}
                      {spinner.startTime ? ` ${spinner.startTime}` : ''} —{' '}
                      {spinner.endDate ?? 'Any end'}
                      {spinner.endTime ? ` ${spinner.endTime}` : ''}
                    </p>
                  )}
                </div>

                <SpinnerWheel
                  colors={assignments.map(assignmentHex)}
                  winnerIndex={winnerIndex !== null && winnerIndex >= 0 ? winnerIndex : null}
                  spinKey={spinKey}
                  selectedIndices={selectedIndices}
                  onToggleSelect={(wheelIndex) => {
                    const assignment = assignments[wheelIndex];
                    if (assignment) {
                      handleToggleSelect(spinner.id, assignment.colorId);
                    }
                  }}
                  disabled={!spinner.activeStatus || results !== null || isSubmitting}
                />

                <div className="mt-6 w-full max-w-[320px] space-y-2">
                  {assignments.length > 0 && (
                    <div className="bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 p-4">
                      <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest mb-2">
                        Color prizes
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {assignments.map((assignment) => (
                          <span
                            key={assignment.id}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-2 py-1 text-xs text-gray-300"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: assignmentHex(assignment) }}
                            />
                            {assignment.color?.colorName ?? `Color ${assignment.colorId}`}{' '}
                            {formatMoney(Number(assignment.amount))}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedAssignments.length > 0 && !results && (
                    <div className="bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 p-4 text-center">
                      <p className="text-sm text-gray-400">
                        <span className="text-white font-bold">
                          {selectedAssignments.length}
                        </span>{' '}
                        color{selectedAssignments.length > 1 ? 's' : ''} selected
                        — total{' '}
                        <span className="text-primary font-black text-lg">
                          {formatMoney(getSpinnerTotal(spinner))}
                        </span>
                      </p>
                    </div>
                  )}

                  {spinnerResult && (
                    <div
                      className={`rounded-2xl border p-4 text-center ${
                        spinnerResult.isWinner
                          ? 'border-green-500/30 bg-green-500/10'
                          : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <p className="text-sm text-gray-300 flex items-center justify-center gap-2">
                        {spinnerResult.isWinner ? (
                          <>
                            <Trophy className="w-4 h-4 text-green-400" />
                            You won{' '}
                            <span className="font-black text-green-400">
                              {formatMoney(spinnerResult.winningAmount)}
                            </span>
                          </>
                        ) : (
                          'No win this time'
                        )}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        Winning color:{' '}
                        {spinnerResult.winningColor?.colorName ?? '—'}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {results && (
          <div className="mt-16 flex justify-center">
            <Button onClick={handleNewSpins} className="gap-2">
              <RotateCcw className="w-4 h-4" /> Play again
            </Button>
          </div>
        )}
      </div>

      {totalSelectedColors > 0 && !results && (
        <div className="fixed bottom-0 left-0 right-0 z-50">
          <div className="bg-gray-900/95 backdrop-blur-2xl border-t border-white/10 shadow-[0_-10px_60px_rgba(0,0,0,0.5)]">
            <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <p className="text-white font-bold text-sm">
                  {totalSelectedColors} color
                  {totalSelectedColors > 1 ? 's' : ''} selected
                </p>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-right">
                  <p className="text-[10px] text-gray-500 font-black uppercase tracking-[0.15em]">
                    Total stakes
                  </p>
                  <p className="text-3xl font-black text-white tracking-tighter">
                    {formatMoney(grandTotal)}
                  </p>
                </div>
                <Button
                  size="lg"
                  onClick={() => void handleSpin()}
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                  className="uppercase tracking-widest font-black"
                >
                  Spin now
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpinPage;
