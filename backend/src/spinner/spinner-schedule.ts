export const SPINNER_TIMEZONE = 'Asia/Kolkata';

export interface KolkataNowParts {
  date: string;
  time: string;
}

export interface SpinnerScheduleInput {
  startDate?: string | null;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
}

const kolkataFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: SPINNER_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export function getKolkataNowParts(now: Date = new Date()): KolkataNowParts {
  const parts = kolkataFormatter.formatToParts(now);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      values[part.type] = part.value;
    }
  }
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}:${values.second}`,
  };
}

export function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

export function normalizeStoredTime(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/.exec(value);
  if (!match) return null;
  return `${match[1]}:${match[2]}:${match[3] ?? '00'}`;
}

const validDateOrNull = (value: string | null | undefined): string | null =>
  value && isValidDateOnly(value) ? value : null;

export function hasSpinnerStarted(
  schedule: SpinnerScheduleInput,
  now: KolkataNowParts,
): boolean {
  const startDate = validDateOrNull(schedule.startDate);
  if (!startDate) return true;
  if (now.date < startDate) return false;
  if (now.date === startDate) {
    const startTime = normalizeStoredTime(schedule.startTime);
    if (startTime && now.time < startTime) return false;
  }
  return true;
}

export function isSpinnerExpired(
  schedule: SpinnerScheduleInput,
  now: KolkataNowParts,
): boolean {
  const endDate = validDateOrNull(schedule.endDate);
  if (!endDate) return false;
  if (now.date > endDate) return true;
  if (now.date === endDate) {
    const endTime = normalizeStoredTime(schedule.endTime);
    if (endTime) return now.time >= endTime;
  }
  return false;
}
