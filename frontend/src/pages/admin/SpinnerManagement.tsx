import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { useSpinners } from '../../context/useSpinners';
import type { Spinner, SpinnerColor } from '../../context/spinnerTypes';
import { Sidebar } from '../../components/layout/Sidebar';
import { Navbar } from '../../components/layout/Navbar';
import { Button } from '../../components/ui/Button';
import { getThrownErrorMessage } from '../../components/auth/authErrors';
import { getColorHex } from '../../utils/colorHex';

const ASSIGNMENT_COUNT = 7;
const ITEMS_PER_PAGE = 5;

interface AssignmentFormRow {
  colorId: number;
  amount: string;
  isWinningColor: boolean;
}

interface SpinnerFormState {
  spinnerName: string;
  totalAmount: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  activeStatus: boolean;
  assignments: AssignmentFormRow[];
}

const formatMoney = (amount: number | null): string =>
  amount === null
    ? '—'
    : `₹${amount.toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      })}`;

const parseMoney = (value: string): number | null => {
  const trimmed = value.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

const toMinorUnits = (value: number): number => Math.round(value * 100);

const isValidDateOnly = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
};

const isValidTimeOnly = (value: string): boolean =>
  /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

const buildCreateForm = (colors: SpinnerColor[]): SpinnerFormState => ({
  spinnerName: '',
  totalAmount: '',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  activeStatus: true,
  assignments: colors.slice(0, ASSIGNMENT_COUNT).map((color, index) => ({
    colorId: color.id,
    amount: '',
    isWinningColor: index === 0,
  })),
});

const buildEditForm = (spinner: Spinner): SpinnerFormState => ({
  spinnerName: spinner.spinnerName,
  totalAmount: spinner.totalAmount === null ? '' : String(spinner.totalAmount),
  startDate: spinner.startDate ?? '',
  endDate: spinner.endDate ?? '',
  startTime: spinner.startTime?.slice(0, 5) ?? '',
  endTime: spinner.endTime?.slice(0, 5) ?? '',
  activeStatus: spinner.activeStatus,
  assignments: [...spinner.colorAssignments]
    .sort((a, b) => a.position - b.position)
    .map((assignment) => ({
      colorId: assignment.colorId,
      amount: String(assignment.amount),
      isWinningColor: assignment.isWinningColor === true,
    })),
});

const validateForm = (form: SpinnerFormState): string => {
  if (!form.spinnerName.trim()) return 'Spinner name is required.';
  if (form.spinnerName.trim().length > 120) {
    return 'Spinner name must be at most 120 characters.';
  }

  const total = parseMoney(form.totalAmount);
  if (total === null || total <= 0) {
    return 'Total amount must be a positive amount with up to two decimals.';
  }

  if (!isValidDateOnly(form.startDate) || !isValidDateOnly(form.endDate)) {
    return 'Start and end dates are required (YYYY-MM-DD).';
  }
  if (form.startDate > form.endDate) {
    return 'Start date must not be after end date.';
  }
  if (!isValidTimeOnly(form.startTime) || !isValidTimeOnly(form.endTime)) {
    return 'Start and end times are required (HH:mm).';
  }
  if (form.startDate === form.endDate && form.startTime > form.endTime) {
    return 'Start time must not be after end time on the same day.';
  }

  if (form.assignments.length !== ASSIGNMENT_COUNT) {
    return `Exactly ${ASSIGNMENT_COUNT} color assignments are required.`;
  }

  const colorIds = form.assignments.map((row) => row.colorId);
  if (colorIds.some((id) => !Number.isInteger(id) || id < 1)) {
    return 'Every segment must have a color selected.';
  }
  if (new Set(colorIds).size !== colorIds.length) {
    return 'Each color can only be used once.';
  }

  let amountSumMinor = 0;
  for (const row of form.assignments) {
    const amount = parseMoney(row.amount);
    if (amount === null || amount < 0) {
      return 'Every segment amount must be zero or more with up to two decimals.';
    }
    amountSumMinor += toMinorUnits(amount);
  }

  if (form.assignments.filter((row) => row.isWinningColor).length !== 1) {
    return 'Exactly one segment must be marked as the winning color.';
  }

  if (amountSumMinor !== toMinorUnits(total)) {
    return 'Segment amounts must add up exactly to the total amount.';
  }

  return '';
};

const inputClassName =
  'w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-primary transition-all';
const labelClassName =
  'block text-[10px] text-gray-500 uppercase font-black tracking-widest mb-1.5';

export const SpinnerManagement: React.FC = () => {
  const {
    spinners,
    spinnerColors,
    fetchAdminSpinners,
    fetchSpinnerColors,
    createSpinner,
    updateSpinner,
    updateSpinnerStatus,
    deleteSpinner,
  } = useSpinners();

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSpinner, setEditingSpinner] = useState<Spinner | null>(null);
  const [form, setForm] = useState<SpinnerFormState | null>(null);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        await Promise.all([fetchAdminSpinners(), fetchSpinnerColors()]);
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
  }, [fetchAdminSpinners, fetchSpinnerColors]);

  const colorById = useMemo(
    () => new Map(spinnerColors.map((color) => [color.id, color])),
    [spinnerColors],
  );

  const filteredSpinners = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return spinners;
    return spinners.filter((spinner) =>
      spinner.spinnerName.toLowerCase().includes(term),
    );
  }, [spinners, searchTerm]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSpinners.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedSpinners = filteredSpinners.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );

  const winningAssignment = (spinner: Spinner) =>
    spinner.colorAssignments.find((assignment) => assignment.isWinningColor);

  const assignmentSumMinor = useMemo(() => {
    if (!form) return 0;
    return form.assignments.reduce((sum, row) => {
      const amount = parseMoney(row.amount);
      return amount === null ? sum : sum + toMinorUnits(amount);
    }, 0);
  }, [form]);

  const totalMinor =
    form !== null ? parseMoney(form.totalAmount) : null;

  const openCreateModal = () => {
    setEditingSpinner(null);
    setForm(buildCreateForm(spinnerColors));
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (spinner: Spinner) => {
    setEditingSpinner(spinner);
    setForm(buildEditForm(spinner));
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSpinner(null);
    setForm(null);
    setFormError('');
  };

  const updateRow = (
    index: number,
    patch: Partial<AssignmentFormRow>,
  ) => {
    setForm((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        assignments: prev.assignments.map((row, rowIndex) =>
          rowIndex === index ? { ...row, ...patch } : row,
        ),
      };
    });
  };

  const setWinningRow = (index: number) => {
    setForm((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        assignments: prev.assignments.map((row, rowIndex) => ({
          ...row,
          isWinningColor: rowIndex === index,
        })),
      };
    });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;

    const validationError = validateForm(form);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const colorAssignments = form.assignments.map((row, index) => ({
      colorId: row.colorId,
      amount: parseMoney(row.amount) ?? 0,
      position: index + 1,
      isWinningColor: row.isWinningColor,
    }));
    const totalAmount = parseMoney(form.totalAmount) ?? 0;

    setIsSaving(true);
    setFormError('');
    try {
      if (editingSpinner) {
        await updateSpinner(editingSpinner.id, {
          spinnerName: form.spinnerName.trim(),
          totalAmount,
          startDate: form.startDate,
          endDate: form.endDate,
          startTime: form.startTime,
          endTime: form.endTime,
          activeStatus: form.activeStatus,
          colorAssignments,
        });
      } else {
        await createSpinner({
          spinnerName: form.spinnerName.trim(),
          totalAmount,
          startDate: form.startDate,
          endDate: form.endDate,
          startTime: form.startTime,
          endTime: form.endTime,
          activeStatus: form.activeStatus,
          colorAssignments,
        });
      }
      closeModal();
    } catch (error) {
      setFormError(
        getThrownErrorMessage(error, 'Failed to save the spinner.'),
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (spinner: Spinner) => {
    setActionError('');
    setBusyId(spinner.id);
    try {
      await updateSpinnerStatus(spinner.id, !spinner.activeStatus);
    } catch (error) {
      setActionError(
        getThrownErrorMessage(error, 'Failed to update spinner status.'),
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (spinner: Spinner) => {
    setActionError('');
    setBusyId(spinner.id);
    try {
      await deleteSpinner(spinner.id);
      setConfirmDeleteId(null);
    } catch (error) {
      setActionError(
        getThrownErrorMessage(error, 'Failed to delete the spinner.'),
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0c10] flex text-foreground">
      <Sidebar />
      <main className="flex-1 ml-64 min-h-screen">
        <Navbar />

        <div className="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-bold text-white tracking-tight">
                Spinner Management
              </h2>
              <p className="text-gray-500 mt-1">
                create spinners with seven color segments, prize amounts and
                one winning color.
              </p>
            </div>
            <Button className="gap-2" onClick={openCreateModal}>
              <Plus className="w-4 h-4" /> Add New Spinner
            </Button>
          </div>

          {loadError && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-red-400">
              {loadError}
            </div>
          )}
          {actionError && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-red-400">
              {actionError}
            </div>
          )}

          {isModalOpen && form && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <div className="bg-gray-900 border border-white/10 rounded-2xl p-6 w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">
                      {editingSpinner ? 'Edit Spinner' : 'Create New Spinner'}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Seven segments, one winning color, and amounts that add
                      up to the total.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={closeModal}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {spinnerColors.length < ASSIGNMENT_COUNT && (
                  <div className="mb-4 rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-2.5 text-xs text-yellow-300">
                    Master colors are still loading or fewer than{' '}
                    {ASSIGNMENT_COUNT} colors are available. Wait for the
                    color list to load before saving.
                  </div>
                )}

                <form
                  onSubmit={(event) => void handleSubmit(event)}
                  className="space-y-4"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="spinner-name" className={labelClassName}>
                        Spinner Name
                      </label>
                      <input
                        id="spinner-name"
                        type="text"
                        value={form.spinnerName}
                        onChange={(e) =>
                          setForm({ ...form, spinnerName: e.target.value })
                        }
                        className={inputClassName}
                        placeholder="e.g. Mega Wheel"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="spinner-start"
                          className={labelClassName}
                        >
                          Start Date
                        </label>
                        <input
                          id="spinner-start"
                          type="date"
                          value={form.startDate}
                          onChange={(e) =>
                            setForm({ ...form, startDate: e.target.value })
                          }
                          className={inputClassName}
                        />
                      </div>
                      <div>
                        <label htmlFor="spinner-end" className={labelClassName}>
                          End Date
                        </label>
                        <input
                          id="spinner-end"
                          type="date"
                          value={form.endDate}
                          onChange={(e) =>
                            setForm({ ...form, endDate: e.target.value })
                          }
                          className={inputClassName}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="spinner-total" className={labelClassName}>
                        Total Amount
                      </label>
                      <input
                        id="spinner-total"
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.totalAmount}
                        onChange={(e) =>
                          setForm({ ...form, totalAmount: e.target.value })
                        }
                        className={inputClassName}
                        placeholder="100"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="spinner-start-time"
                          className={labelClassName}
                        >
                          Start Time
                        </label>
                        <input
                          id="spinner-start-time"
                          type="time"
                          value={form.startTime}
                          onChange={(e) =>
                            setForm({ ...form, startTime: e.target.value })
                          }
                          className={inputClassName}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="spinner-end-time"
                          className={labelClassName}
                        >
                          End Time
                        </label>
                        <input
                          id="spinner-end-time"
                          type="time"
                          value={form.endTime}
                          onChange={(e) =>
                            setForm({ ...form, endTime: e.target.value })
                          }
                          className={inputClassName}
                        />
                      </div>
                    </div>
                  </div>

                  <label className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.03] px-4 py-2.5 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={form.activeStatus}
                      onChange={(e) =>
                        setForm({ ...form, activeStatus: e.target.checked })
                      }
                      className="h-4 w-4 rounded accent-primary"
                    />
                    Active (available for spins during its schedule)
                  </label>

                  <div>
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                      <p className={`${labelClassName} mb-0`}>
                        Segments — exactly {ASSIGNMENT_COUNT}
                      </p>
                      <p
                        className={`text-xs ${
                          totalMinor !== null &&
                          assignmentSumMinor === toMinorUnits(totalMinor)
                            ? 'text-green-400'
                            : 'text-gray-500'
                        }`}
                      >
                        Segment total: {formatMoney(assignmentSumMinor / 100)}{' '}
                        — must equal{' '}
                        {totalMinor === null
                          ? 'the total amount'
                          : formatMoney(totalMinor)}
                      </p>
                    </div>
                    <div className="space-y-1.5">
                      {form.assignments.map((row, index) => {
                        const selectedColor = colorById.get(row.colorId);
                        const usedColorIds = new Set(
                          form.assignments
                            .map((item) => item.colorId)
                            .filter((id) => id !== row.colorId),
                        );
                        return (
                          <div
                            key={index}
                            className="flex flex-wrap items-center gap-2 rounded-lg border border-white/5 bg-white/[0.03] px-2.5 py-1.5"
                          >
                            <span className="w-5 shrink-0 text-center text-xs font-black text-gray-400">
                              {index + 1}
                            </span>
                            <label className="flex min-w-[9rem] flex-1 items-center gap-2">
                              <span
                                className="h-4 w-4 shrink-0 rounded-full border border-white/20"
                                style={{
                                  backgroundColor: getColorHex(selectedColor),
                                }}
                              />
                              <span className="sr-only">
                                Color for segment {index + 1}
                              </span>
                              <select
                                value={row.colorId}
                                onChange={(e) =>
                                  updateRow(index, {
                                    colorId: Number(e.target.value),
                                  })
                                }
                                className="w-full bg-gray-900 border border-white/10 rounded-md px-2 py-1.5 text-xs text-white focus:outline-none focus:border-primary"
                              >
                                {spinnerColors.map((color) => (
                                  <option
                                    key={color.id}
                                    value={color.id}
                                    disabled={usedColorIds.has(color.id)}
                                  >
                                    {color.colorName}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <label className="w-24 shrink-0">
                              <span className="sr-only">
                                Amount for segment {index + 1}
                              </span>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={row.amount}
                                onChange={(e) =>
                                  updateRow(index, { amount: e.target.value })
                                }
                                className="w-full bg-white/5 border border-white/10 rounded-md px-2 py-1.5 text-xs text-white focus:outline-none focus:border-primary"
                                placeholder="Amount ₹"
                              />
                            </label>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={row.isWinningColor}
                              aria-label={`Set segment ${index + 1} as the winning color`}
                              onClick={() => setWinningRow(index)}
                              className={`inline-flex min-w-[6.25rem] items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] font-bold transition-all ${
                                row.isWinningColor
                                  ? 'border-yellow-400/40 bg-yellow-400/10 text-yellow-300'
                                  : 'border-white/10 bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <span
                                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full transition-colors ${
                                  row.isWinningColor
                                    ? 'bg-yellow-400'
                                    : 'bg-white/20'
                                }`}
                              >
                                <span
                                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${
                                    row.isWinningColor
                                      ? 'left-[14px]'
                                      : 'left-0.5'
                                  }`}
                                />
                              </span>
                              <Trophy
                                className={`h-3.5 w-3.5 ${
                                  row.isWinningColor
                                    ? 'text-yellow-400'
                                    : 'text-gray-500'
                                }`}
                              />
                              {row.isWinningColor ? 'Winner' : 'Enable'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="flex gap-3 pt-1">
                    <Button
                      type="button"
                      variant="secondary"
                      className="flex-1"
                      onClick={closeModal}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      isLoading={isSaving}
                      disabled={
                        isSaving || spinnerColors.length < ASSIGNMENT_COUNT
                      }
                    >
                      {editingSpinner ? 'Save Changes' : 'Create Spinner'}
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <div className="bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white/5 overflow-hidden">
            <div className="p-8 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-white">All Spinners</h3>
                <p className="text-gray-500 text-sm">
                  Seven segments each, one winning color, soft-delete keeps
                  spin history.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    aria-label="Search spinners"
                    placeholder="Search spinners..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-primary w-64"
                  />
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="px-8 py-12 text-center text-gray-500">
                Loading spinners…
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-white/5 text-[10px] text-gray-500 uppercase font-black tracking-widest">
                      <th className="px-8 py-4">Name</th>
                      <th className="px-8 py-4">Schedule</th>
                      <th className="px-8 py-4">Total</th>
                      <th className="px-8 py-4">Status</th>
                      <th className="px-8 py-4">Winning Color</th>
                      <th className="px-8 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginatedSpinners.map((spinner) => {
                      const winner = winningAssignment(spinner);
                      const isBusy = busyId === spinner.id;
                      return (
                        <tr
                          key={spinner.id}
                          className="hover:bg-white/[0.02] transition-colors"
                        >
                          <td className="px-8 py-4">
                            <span className="text-white font-bold">
                              {spinner.spinnerName}
                            </span>
                            <span className="block text-xs text-gray-500">
                              {spinner.colorAssignments.length} segments
                            </span>
                          </td>
                          <td className="px-8 py-4 text-sm text-gray-400 whitespace-nowrap">
                            {spinner.startDate ?? '—'}
                            {spinner.startTime ? ` ${spinner.startTime}` : ''} →{' '}
                            {spinner.endDate ?? '—'}
                            {spinner.endTime ? ` ${spinner.endTime}` : ''}
                          </td>
                          <td className="px-8 py-4">
                            <span className="text-primary font-bold">
                              {formatMoney(spinner.totalAmount)}
                            </span>
                          </td>
                          <td className="px-8 py-4">
                            <span
                              className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase ${
                                spinner.activeStatus
                                  ? 'bg-green-500/10 text-green-500'
                                  : 'bg-red-500/10 text-red-500'
                              }`}
                            >
                              {spinner.activeStatus ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-8 py-4">
                            {winner ? (
                              <span className="inline-flex items-center gap-2 text-sm text-gray-300">
                                <span
                                  className="h-5 w-5 rounded-full border border-white/20"
                                  style={{
                                    backgroundColor: getColorHex(winner.color),
                                  }}
                                />
                                {winner.color?.colorName ?? `Color ${winner.colorId}`}
                                <span className="text-gray-500">
                                  {formatMoney(winner.amount)}
                                </span>
                              </span>
                            ) : (
                              <span className="text-gray-600 text-xs italic">
                                Not configured
                              </span>
                            )}
                          </td>
                          <td className="px-8 py-4 text-right">
                            {confirmDeleteId === spinner.id ? (
                              <span className="inline-flex items-center gap-2 text-xs">
                                <span className="text-gray-400">
                                  Delete? History is kept.
                                </span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => void handleDelete(spinner)}
                                  className="text-red-400 hover:bg-red-500/10"
                                >
                                  Confirm
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => setConfirmDeleteId(null)}
                                >
                                  Cancel
                                </Button>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Edit ${spinner.spinnerName}`}
                                  onClick={() => openEditModal(spinner)}
                                  className="text-gray-300"
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={isBusy}
                                  aria-label={`${
                                    spinner.activeStatus ? 'Deactivate' : 'Activate'
                                  } ${spinner.spinnerName}`}
                                  onClick={() => void handleToggleStatus(spinner)}
                                  className={
                                    spinner.activeStatus
                                      ? 'text-red-400'
                                      : 'text-green-400'
                                  }
                                >
                                  <RefreshCcw className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Delete ${spinner.spinnerName}`}
                                  onClick={() => setConfirmDeleteId(spinner.id)}
                                  className="text-red-400 hover:bg-red-500/10"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {paginatedSpinners.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-8 py-12 text-center text-gray-500 italic"
                        >
                          {spinners.length === 0
                            ? 'No spinners yet. Create the first one.'
                            : 'No spinners found matching your search.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div className="p-8 border-t border-white/5 flex items-center justify-between">
                <p className="text-sm text-gray-500">
                  Showing{' '}
                  <span className="text-white font-bold">
                    {(safePage - 1) * ITEMS_PER_PAGE + 1}
                  </span>{' '}
                  to{' '}
                  <span className="text-white font-bold">
                    {Math.min(safePage * ITEMS_PER_PAGE, filteredSpinners.length)}
                  </span>{' '}
                  of{' '}
                  <span className="text-white font-bold">
                    {filteredSpinners.length}
                  </span>{' '}
                  results
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage === 1}
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }).map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setCurrentPage(i + 1)}
                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                          safePage === i + 1
                            ? 'bg-primary text-black'
                            : 'bg-white/5 text-gray-400 hover:bg-white/10'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={safePage === totalPages}
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                    }
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default SpinnerManagement;
