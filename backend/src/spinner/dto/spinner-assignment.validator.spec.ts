import {
  validateSpinnerAssignmentSet,
  validateSpinnerDateRange,
  validateSpinnerSchedule,
} from './spinner-assignment.validator';

const buildAssignments = () =>
  Array.from({ length: 7 }, (_, index) => ({
    colorId: index + 1,
    amount: 10,
    position: index + 1,
    isWinningColor: index === 0,
  }));

describe('spinner assignment validator', () => {
  it('accepts seven unique colors, positions, one winner, and a matching total', () => {
    expect(validateSpinnerAssignmentSet(buildAssignments(), 70)).toEqual([]);
  });

  it('accepts assignments without a total when the total is not required', () => {
    expect(
      validateSpinnerAssignmentSet(buildAssignments(), undefined, false),
    ).toEqual([]);
  });

  it('rejects duplicate colors and positions', () => {
    const assignments = buildAssignments();
    assignments[1].colorId = assignments[0].colorId;
    assignments[2].position = assignments[0].position;

    const errors = validateSpinnerAssignmentSet(assignments, 70);

    expect(errors).toContain(
      'colorAssignments must not contain duplicate colors',
    );
    expect(errors).toContain(
      'colorAssignments must not contain duplicate positions',
    );
  });

  it('requires exactly one winning color', () => {
    const assignments = buildAssignments();
    assignments[1].isWinningColor = true;

    expect(validateSpinnerAssignmentSet(assignments, 70)).toContain(
      'colorAssignments must contain exactly one winning color',
    );
  });

  it('rejects assignments with no winning color', () => {
    const assignments = buildAssignments();
    assignments.forEach((assignment) => {
      assignment.isWinningColor = false;
    });

    expect(validateSpinnerAssignmentSet(assignments, 70)).toContain(
      'colorAssignments must contain exactly one winning color',
    );
  });

  it('rejects amounts that do not sum to the total', () => {
    expect(validateSpinnerAssignmentSet(buildAssignments(), 70.01)).toContain(
      'color assignment amounts must sum to totalAmount',
    );
  });

  it('rejects invalid assignment amounts', () => {
    const assignments = buildAssignments();
    assignments[0].amount = 10.001;

    expect(validateSpinnerAssignmentSet(assignments, 70)).toContain(
      'colorAssignments[0].amount must be a non-negative number with at most two decimal places',
    );
  });

  it('accepts a valid date-only range', () => {
    expect(validateSpinnerDateRange('2026-01-01', '2026-12-31')).toEqual([]);
  });

  it('rejects invalid, impossible, and inverted dates', () => {
    expect(validateSpinnerDateRange('2026-1-1', undefined)).toContain(
      'startDate must be a valid date in YYYY-MM-DD format',
    );
    expect(validateSpinnerDateRange('2026-02-30', undefined)).toContain(
      'startDate must be a valid date in YYYY-MM-DD format',
    );
    expect(validateSpinnerDateRange('2026-12-31', '2026-01-01')).toContain(
      'startDate must not be after endDate',
    );
  });

  it('accepts a valid date and time schedule', () => {
    expect(
      validateSpinnerSchedule('2026-01-01', '2026-01-01', '09:00', '17:00'),
    ).toEqual([]);
    expect(
      validateSpinnerSchedule('2026-01-01', '2026-12-31', '18:00', '09:00'),
    ).toEqual([]);
  });

  it('accepts times with seconds', () => {
    expect(
      validateSpinnerSchedule(
        '2026-01-01',
        '2026-01-01',
        '09:30:00',
        '18:00:00',
      ),
    ).toEqual([]);
  });

  it('rejects an inverted time range on the same day', () => {
    expect(
      validateSpinnerSchedule('2026-01-01', '2026-01-01', '18:00', '09:00'),
    ).toContain(
      'endTime must be after startTime when startDate and endDate are the same',
    );
  });

  it('rejects equal start and end times on the same day', () => {
    expect(
      validateSpinnerSchedule('2026-01-01', '2026-01-01', '09:00', '09:00'),
    ).toContain(
      'endTime must be after startTime when startDate and endDate are the same',
    );
    expect(
      validateSpinnerSchedule(
        '2026-01-01',
        '2026-01-01',
        '09:00:00',
        '09:00:00',
      ),
    ).toContain(
      'endTime must be after startTime when startDate and endDate are the same',
    );
  });

  it('accepts a cross-day schedule where the end time is earlier in the day', () => {
    expect(
      validateSpinnerSchedule('2026-01-01', '2026-01-03', '18:00', '09:00'),
    ).toEqual([]);
  });

  it('rejects malformed times and times without their date', () => {
    expect(
      validateSpinnerSchedule('2026-01-01', '2026-01-02', '9:00', '17:00'),
    ).toContain('startTime must be a valid time in HH:mm or HH:mm:ss format');
    expect(
      validateSpinnerSchedule(null, '2026-01-02', '09:00', '17:00'),
    ).toContain('startTime requires a startDate');
    expect(
      validateSpinnerSchedule('2026-01-01', null, '09:00', '17:00'),
    ).toContain('endTime requires an endDate');
  });

  it('requires both times together', () => {
    expect(
      validateSpinnerSchedule('2026-01-01', '2026-01-02', '09:00', undefined),
    ).toContain('startTime and endTime must be provided together');
  });
});
