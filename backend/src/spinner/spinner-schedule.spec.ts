import {
  getKolkataNowParts,
  hasSpinnerStarted,
  isSpinnerExpired,
  normalizeStoredTime,
} from './spinner-schedule';

describe('spinner schedule (Asia/Kolkata)', () => {
  it('converts UTC instants to Kolkata date and time', () => {
    // 2026-06-15T19:00:00Z is 2026-06-16 00:30 in Asia/Kolkata.
    expect(getKolkataNowParts(new Date('2026-06-15T19:00:00.000Z'))).toEqual({
      date: '2026-06-16',
      time: '00:30:00',
    });
    // 2026-06-15T03:30:00Z is 2026-06-15 09:00 in Asia/Kolkata.
    expect(getKolkataNowParts(new Date('2026-06-15T03:30:00.000Z'))).toEqual({
      date: '2026-06-15',
      time: '09:00:00',
    });
  });

  it('normalizes stored TIME values to HH:mm:ss', () => {
    expect(normalizeStoredTime('09:00')).toBe('09:00:00');
    expect(normalizeStoredTime('09:00:30')).toBe('09:00:30');
    expect(normalizeStoredTime(null)).toBeNull();
    expect(normalizeStoredTime('9:00')).toBeNull();
  });

  const schedule = {
    startDate: '2026-06-15',
    endDate: '2026-06-15',
    startTime: '09:00',
    endTime: '17:00',
  };

  it('expires exactly at the end date/time and not one second before', () => {
    expect(
      isSpinnerExpired(schedule, { date: '2026-06-15', time: '16:59:59' }),
    ).toBe(false);
    expect(
      isSpinnerExpired(schedule, { date: '2026-06-15', time: '17:00:00' }),
    ).toBe(true);
    expect(
      isSpinnerExpired(schedule, { date: '2026-06-15', time: '17:00:30' }),
    ).toBe(true);
    expect(
      isSpinnerExpired(schedule, { date: '2026-06-16', time: '00:00:00' }),
    ).toBe(true);
  });

  it('has not started before the start date/time', () => {
    expect(
      hasSpinnerStarted(schedule, { date: '2026-06-14', time: '23:59:59' }),
    ).toBe(false);
    expect(
      hasSpinnerStarted(schedule, { date: '2026-06-15', time: '08:59:59' }),
    ).toBe(false);
    expect(
      hasSpinnerStarted(schedule, { date: '2026-06-15', time: '09:00:00' }),
    ).toBe(true);
  });

  it('never expires spinners without an end date', () => {
    const farFuture = { date: '2099-01-01', time: '00:00:00' };
    expect(
      isSpinnerExpired({ endDate: null, endTime: '17:00' }, farFuture),
    ).toBe(false);
    expect(isSpinnerExpired({}, farFuture)).toBe(false);
    expect(isSpinnerExpired({ endDate: 'not-a-date' }, farFuture)).toBe(false);
  });

  it('expires date-only schedules the day after the end date', () => {
    const dateOnly = { endDate: '2026-06-15', endTime: null };
    expect(
      isSpinnerExpired(dateOnly, { date: '2026-06-15', time: '23:59:59' }),
    ).toBe(false);
    expect(
      isSpinnerExpired(dateOnly, { date: '2026-06-16', time: '00:00:00' }),
    ).toBe(true);
  });

  it('treats a missing start date as already started', () => {
    expect(
      hasSpinnerStarted(
        { startDate: null, startTime: '09:00' },
        { date: '2000-01-01', time: '00:00:00' },
      ),
    ).toBe(true);
  });
});
