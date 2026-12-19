import { describe, expect, it } from 'vitest';
import type { Spinner, SpinnerColor } from '../../context/spinnerTypes';
import {
  buildCreateForm,
  buildEditForm,
  parseStoredTime,
  timePartsTo24h,
  validateForm,
  type SpinnerFormState,
} from './spinnerForm';

const buildColors = (): SpinnerColor[] =>
  Array.from({ length: 9 }, (_, index) => ({
    id: index + 1,
    colorName: `Color ${index + 1}`,
    colorSlug: `color-${index + 1}`,
    hexCode: '#123456',
  }));

const buildValidForm = (): SpinnerFormState => ({
  spinnerName: 'Lucky Seven',
  totalAmount: '70',
  startDate: '2026-01-01',
  endDate: '2026-01-02',
  startTime: '09:00',
  endTime: '17:00',
  activeStatus: true,
  assignments: Array.from({ length: 7 }, (_, index) => ({
    colorId: index + 1,
    amount: '10',
    isWinningColor: index === 2,
  })),
});

const buildExistingSpinner = (): Spinner => ({
  id: 42,
  spinnerName: 'Lucky Seven',
  totalAmount: 70,
  startDate: '2026-01-01',
  endDate: '2026-12-31',
  startTime: '09:00:00',
  endTime: '17:00:00',
  activeStatus: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  colorAssignments: Array.from({ length: 7 }, (_, index) => ({
    id: index + 1,
    colorId: index + 1,
    amount: 10,
    position: index + 1,
    isWinningColor: index === 4,
    color: buildColors()[index],
  })),
});

describe('spinner create form', () => {
  it('starts with all seven winning segment toggles OFF', () => {
    const form = buildCreateForm(buildColors());

    expect(form.assignments).toHaveLength(7);
    expect(form.assignments.every((row) => !row.isWinningColor)).toBe(true);
    expect(form.activeStatus).toBe(true);
  });

  it('rejects submission when no winning segment is selected', () => {
    const form = buildValidForm();
    form.assignments.forEach((row) => {
      row.isWinningColor = false;
    });

    expect(validateForm(form)).toBe(
      'No winning segment is selected. Please enable exactly one winning segment.',
    );
  });

  it('rejects submission when multiple winning segments are selected', () => {
    const form = buildValidForm();
    form.assignments[5].isWinningColor = true;

    expect(validateForm(form)).toBe(
      'Multiple winning segments are selected. Please enable exactly one winning segment.',
    );
  });

  it('accepts a valid form with exactly one winning segment', () => {
    expect(validateForm(buildValidForm())).toBe('');
  });

  it('rejects a missing, negative, or over-precise segment amount', () => {
    for (const amount of ['', '-1', '5.001']) {
      const form = buildValidForm();
      form.assignments[3].amount = amount;

      expect(validateForm(form)).toBe(
        'Every segment amount must be zero or more with up to two decimals.',
      );
    }
  });

  it('accepts a zero segment amount', () => {
    const form = buildValidForm();
    form.assignments[0].amount = '0';
    form.totalAmount = '60';

    expect(validateForm(form)).toBe('');
  });

  it('requires segment amounts to sum to the total', () => {
    const form = buildValidForm();
    form.assignments[0].amount = '11';

    expect(validateForm(form)).toBe(
      'Segment amounts must add up exactly to the total amount.',
    );
  });
});

describe('spinner edit form', () => {
  it('loads the saved winning segment selection', () => {
    const form = buildEditForm(buildExistingSpinner());

    expect(form.assignments.map((row) => row.isWinningColor)).toEqual([
      false,
      false,
      false,
      false,
      true,
      false,
      false,
    ]);
    expect(form.activeStatus).toBe(false);
    expect(form.assignments.map((row) => row.amount)).toEqual([
      '10',
      '10',
      '10',
      '10',
      '10',
      '10',
      '10',
    ]);
    expect(validateForm(form)).toBe('');
  });
});

describe('spinner time seconds (12-hour picker)', () => {
  it('parses stored seconds into the 12-hour picker parts', () => {
    expect(parseStoredTime('17:00:30')).toEqual({
      hour: '05',
      minute: '00',
      second: '30',
      period: 'PM',
    });
    expect(parseStoredTime('09:05')).toEqual({
      hour: '09',
      minute: '05',
      second: '00',
      period: 'AM',
    });
  });

  it('round-trips stored times with seconds through the 12-hour parts', () => {
    expect(timePartsTo24h(parseStoredTime('23:59:58'))).toBe('23:59:58');
    expect(
      timePartsTo24h({ hour: '12', minute: '00', second: '05', period: 'AM' }),
    ).toBe('00:00:05');
    expect(
      timePartsTo24h({ hour: '12', minute: '00', second: '05', period: 'PM' }),
    ).toBe('12:00:05');
  });

  it('preserves seconds when loading an existing spinner for editing', () => {
    const spinner = buildExistingSpinner();
    spinner.startTime = '09:00:30';
    spinner.endTime = '17:00:45';

    const form = buildEditForm(spinner);

    expect(form.startTime).toBe('09:00:30');
    expect(form.endTime).toBe('17:00:45');
    expect(validateForm(form)).toBe('');
  });

  it('rejects equal start and end times including seconds on the same day', () => {
    const form = buildValidForm();
    form.endDate = form.startDate;
    form.startTime = '17:00:30';
    form.endTime = '17:00:30';

    expect(validateForm(form)).toBe(
      'End time must be after start time on the same day.',
    );
  });
});

describe('spinner schedule validation', () => {
  it('rejects equal start and end times on the same day', () => {
    const form = buildValidForm();
    form.endDate = form.startDate;
    form.endTime = form.startTime;

    expect(validateForm(form)).toBe(
      'End time must be after start time on the same day.',
    );
  });

  it('rejects an end time before the start time on the same day', () => {
    const form = buildValidForm();
    form.endDate = form.startDate;
    form.startTime = '18:00';
    form.endTime = '09:00';

    expect(validateForm(form)).toBe(
      'End time must be after start time on the same day.',
    );
  });

  it('accepts a cross-day schedule where the end time is earlier in the day', () => {
    const form = buildValidForm();
    form.startTime = '18:00';
    form.endTime = '09:00';

    expect(validateForm(form)).toBe('');
  });

  it('rejects an end date before the start date', () => {
    const form = buildValidForm();
    form.startDate = '2026-01-02';
    form.endDate = '2026-01-01';

    expect(validateForm(form)).toBe('Start date must not be after end date.');
  });
});
