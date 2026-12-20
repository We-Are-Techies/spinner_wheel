export interface SpinnerScheduleFields {
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
}

export const formatScheduleDate = (value: string | null): string => {
  if (!value) {
    return '';
  }

  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) {
    return value;
  }

  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

export const formatScheduleTime = (value: string | null): string =>
  value ? value.slice(0, 5) : '';

export const formatSpinnerSchedule = (
  schedule: SpinnerScheduleFields,
): string => {
  const startDate = formatScheduleDate(schedule.startDate);
  const endDate = formatScheduleDate(schedule.endDate);
  const startTime = formatScheduleTime(schedule.startTime);
  const endTime = formatScheduleTime(schedule.endTime);

  if (!startDate && !endDate && !startTime && !endTime) {
    return 'No schedule limit';
  }

  const start = startDate
    ? `${startDate}${startTime ? `, ${startTime}` : ''}`
    : 'Now';
  const end = endDate
    ? `${endDate}${endTime ? `, ${endTime}` : ''}`
    : 'Open';
  const timezone = startTime || endTime ? ' IST' : '';

  return `${start} – ${end}${timezone}`;
};
