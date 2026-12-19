import type { Spinner, SpinnerColor } from '../../context/spinnerTypes';

export const ASSIGNMENT_COUNT = 7;

export interface AssignmentFormRow {
  colorId: number;
  amount: string;
  isWinningColor: boolean;
}

export interface SpinnerFormState {
  spinnerName: string;
  totalAmount: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  activeStatus: boolean;
  assignments: AssignmentFormRow[];
}

export const parseMoney = (value: string): number | null => {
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
  /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value);

export interface TimeParts12h {
  hour: string;
  minute: string;
  second: string;
  period: 'AM' | 'PM';
}

const EMPTY_TIME_PARTS: TimeParts12h = {
  hour: '',
  minute: '',
  second: '',
  period: 'AM',
};

const padTwo = (value: number): string => String(value).padStart(2, '0');

export const parseStoredTime = (
  value: string | null | undefined,
): TimeParts12h => {
  if (!value) return { ...EMPTY_TIME_PARTS };
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(value);
  if (!match) return { ...EMPTY_TIME_PARTS };

  const hour24 = Number(match[1]);
  return {
    hour: padTwo(hour24 % 12 === 0 ? 12 : hour24 % 12),
    minute: match[2],
    second: match[3] ?? '00',
    period: hour24 >= 12 ? 'PM' : 'AM',
  };
};

export const timePartsTo24h = (parts: TimeParts12h): string => {
  if (!parts.hour || !parts.minute) return '';

  const hour = Number(parts.hour);
  const hour24 =
    parts.period === 'AM'
      ? hour === 12
        ? 0
        : hour
      : hour === 12
        ? 12
        : hour + 12;

  const second = parts.second || '00';
  if (!/^[0-5]\d$/.test(second)) return '';

  return `${padTwo(hour24)}:${parts.minute}:${second}`;
};

export const toTimeInputValue = (value: string | null): string =>
  timePartsTo24h(parseStoredTime(value));

export const buildCreateForm = (colors: SpinnerColor[]): SpinnerFormState => ({
  spinnerName: '',
  totalAmount: '',
  startDate: '',
  endDate: '',
  startTime: '',
  endTime: '',
  activeStatus: true,
  assignments: colors.slice(0, ASSIGNMENT_COUNT).map((color) => ({
    colorId: color.id,
    amount: '',
    isWinningColor: false,
  })),
});

export const buildEditForm = (spinner: Spinner): SpinnerFormState => ({
  spinnerName: spinner.spinnerName,
  totalAmount: spinner.totalAmount === null ? '' : String(spinner.totalAmount),
  startDate: spinner.startDate ?? '',
  endDate: spinner.endDate ?? '',
  startTime: toTimeInputValue(spinner.startTime),
  endTime: toTimeInputValue(spinner.endTime),
  activeStatus: spinner.activeStatus,
  assignments: [...spinner.colorAssignments]
    .sort((a, b) => a.position - b.position)
    .map((assignment) => ({
      colorId: assignment.colorId,
      amount: String(assignment.amount),
      isWinningColor: assignment.isWinningColor === true,
    })),
});

export const validateForm = (form: SpinnerFormState): string => {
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
    return 'Start and end times are required.';
  }
  if (form.startDate === form.endDate && form.startTime >= form.endTime) {
    return 'End time must be after start time on the same day.';
  }

  if (form.assignments.length !== ASSIGNMENT_COUNT) {
    return `Exactly ${ASSIGNMENT_COUNT} segment assignments are required.`;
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

  const winningSegmentCount = form.assignments.filter(
    (row) => row.isWinningColor,
  ).length;
  if (winningSegmentCount === 0) {
    return 'No winning segment is selected. Please enable exactly one winning segment.';
  }
  if (winningSegmentCount > 1) {
    return 'Multiple winning segments are selected. Please enable exactly one winning segment.';
  }

  if (amountSumMinor !== toMinorUnits(total)) {
    return 'Segment amounts must add up exactly to the total amount.';
  }

  return '';
};
