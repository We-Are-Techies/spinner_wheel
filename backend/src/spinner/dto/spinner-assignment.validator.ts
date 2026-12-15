import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

export const SPINNER_COLOR_COUNT = 7;
export const SPINNER_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;

interface SpinnerAssignmentInput {
  colorId?: unknown;
  amount?: unknown;
  position?: unknown;
  isWinningColor?: unknown;
}

const hasAtMostTwoDecimalPlaces = (value: number): boolean =>
  Math.abs(Math.round(value * 100) - value * 100) < 1e-6;

export const toMinorUnits = (value: number): number => Math.round(value * 100);

const isStrictTimeOnly = (value: string): boolean => {
  return SPINNER_TIME_PATTERN.test(value);
};

const withSeconds = (value: string): string => {
  const [hours, minutes, seconds = '00'] = value.split(':');
  return `${hours}:${minutes}:${seconds}`;
};

const isStrictDateOnly = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
};

export function validateSpinnerDateRange(
  startDate: unknown,
  endDate: unknown,
): string[] {
  const errors: string[] = [];
  let startDateValue: string | undefined;
  let endDateValue: string | undefined;

  if (startDate !== undefined && startDate !== null) {
    if (typeof startDate !== 'string' || !isStrictDateOnly(startDate)) {
      errors.push('startDate must be a valid date in YYYY-MM-DD format');
    } else {
      startDateValue = startDate;
    }
  }

  if (endDate !== undefined && endDate !== null) {
    if (typeof endDate !== 'string' || !isStrictDateOnly(endDate)) {
      errors.push('endDate must be a valid date in YYYY-MM-DD format');
    } else {
      endDateValue = endDate;
    }
  }

  if (
    startDateValue !== undefined &&
    endDateValue !== undefined &&
    startDateValue > endDateValue
  ) {
    errors.push('startDate must not be after endDate');
  }

  return errors;
}

export function validateSpinnerSchedule(
  startDate: unknown,
  endDate: unknown,
  startTime: unknown,
  endTime: unknown,
): string[] {
  const errors = validateSpinnerDateRange(startDate, endDate);
  let startTimeValue: string | undefined;
  let endTimeValue: string | undefined;

  if (startTime !== undefined && startTime !== null) {
    if (typeof startTime !== 'string' || !isStrictTimeOnly(startTime)) {
      errors.push('startTime must be a valid time in HH:mm or HH:mm:ss format');
    } else {
      startTimeValue = withSeconds(startTime);
    }
    if (startDate === undefined || startDate === null) {
      errors.push('startTime requires a startDate');
    }
  }

  if (endTime !== undefined && endTime !== null) {
    if (typeof endTime !== 'string' || !isStrictTimeOnly(endTime)) {
      errors.push('endTime must be a valid time in HH:mm or HH:mm:ss format');
    } else {
      endTimeValue = withSeconds(endTime);
    }
    if (endDate === undefined || endDate === null) {
      errors.push('endTime requires an endDate');
    }
  }

  const hasStartTime = startTime !== undefined && startTime !== null;
  const hasEndTime = endTime !== undefined && endTime !== null;
  if (hasStartTime !== hasEndTime) {
    errors.push('startTime and endTime must be provided together');
  }

  if (
    typeof startDate === 'string' &&
    typeof endDate === 'string' &&
    isStrictDateOnly(startDate) &&
    isStrictDateOnly(endDate) &&
    startDate === endDate &&
    startTimeValue !== undefined &&
    endTimeValue !== undefined &&
    startTimeValue > endTimeValue
  ) {
    errors.push(
      'startTime must not be after endTime when startDate and endDate are the same',
    );
  }

  return Array.from(new Set(errors));
}

export function validateSpinnerAssignmentSet(
  assignments: unknown,
  totalAmount: unknown,
  requireTotalAmount = true,
): string[] {
  if (!Array.isArray(assignments)) {
    return ['colorAssignments must be an array'];
  }

  const errors: string[] = [];
  if (assignments.length !== SPINNER_COLOR_COUNT) {
    errors.push(
      `colorAssignments must contain exactly ${SPINNER_COLOR_COUNT} items`,
    );
  }

  const colorIds = new Set<number>();
  const positions = new Set<number>();
  let winningColorCount = 0;
  let amountTotalInMinorUnits = 0;
  let amountsAreValid = true;

  assignments.forEach((assignment, index) => {
    if (typeof assignment !== 'object' || assignment === null) {
      errors.push(`colorAssignments[${index}] must be an object`);
      amountsAreValid = false;
      return;
    }

    const input = assignment as SpinnerAssignmentInput;

    if (
      typeof input.colorId !== 'number' ||
      !Number.isInteger(input.colorId) ||
      input.colorId < 1
    ) {
      errors.push(
        `colorAssignments[${index}].colorId must be a positive integer`,
      );
    } else if (colorIds.has(input.colorId)) {
      errors.push('colorAssignments must not contain duplicate colors');
    } else {
      colorIds.add(input.colorId);
    }

    if (
      typeof input.position !== 'number' ||
      !Number.isInteger(input.position) ||
      input.position < 1 ||
      input.position > SPINNER_COLOR_COUNT
    ) {
      errors.push(
        `colorAssignments[${index}].position must be an integer between 1 and ${SPINNER_COLOR_COUNT}`,
      );
    } else if (positions.has(input.position)) {
      errors.push('colorAssignments must not contain duplicate positions');
    } else {
      positions.add(input.position);
    }

    if (
      typeof input.amount !== 'number' ||
      !Number.isFinite(input.amount) ||
      input.amount < 0 ||
      !hasAtMostTwoDecimalPlaces(input.amount)
    ) {
      errors.push(
        `colorAssignments[${index}].amount must be a non-negative number with at most two decimal places`,
      );
      amountsAreValid = false;
    } else {
      amountTotalInMinorUnits += toMinorUnits(input.amount);
    }

    if (typeof input.isWinningColor !== 'boolean') {
      errors.push(
        `colorAssignments[${index}].isWinningColor must be a boolean`,
      );
    } else if (input.isWinningColor) {
      winningColorCount += 1;
    }
  });

  if (positions.size !== SPINNER_COLOR_COUNT) {
    errors.push(
      `colorAssignments must use each position from 1 to ${SPINNER_COLOR_COUNT} exactly once`,
    );
  }

  if (winningColorCount !== 1) {
    errors.push('colorAssignments must contain exactly one winning color');
  }

  if (totalAmount !== undefined || requireTotalAmount) {
    if (
      typeof totalAmount !== 'number' ||
      !Number.isFinite(totalAmount) ||
      totalAmount <= 0 ||
      !hasAtMostTwoDecimalPlaces(totalAmount)
    ) {
      errors.push(
        'totalAmount must be a positive number with at most two decimal places',
      );
    } else if (
      amountsAreValid &&
      amountTotalInMinorUnits !== toMinorUnits(totalAmount)
    ) {
      errors.push('color assignment amounts must sum to totalAmount');
    }
  }

  return Array.from(new Set(errors));
}

@ValidatorConstraint({ name: 'isValidSpinnerAssignmentSet', async: false })
export class IsValidSpinnerAssignmentSetConstraint implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments): boolean {
    const [totalAmountProperty = 'totalAmount'] = args.constraints as string[];
    const totalAmount = (args.object as Record<string, unknown>)[
      totalAmountProperty
    ];
    return validateSpinnerAssignmentSet(value, totalAmount, false).length === 0;
  }

  defaultMessage(args: ValidationArguments): string {
    const [totalAmountProperty = 'totalAmount'] = args.constraints as string[];
    const totalAmount = (args.object as Record<string, unknown>)[
      totalAmountProperty
    ];
    return validateSpinnerAssignmentSet(args.value, totalAmount, false).join(
      '; ',
    );
  }
}

export function IsValidSpinnerAssignmentSet(
  totalAmountProperty = 'totalAmount',
  validationOptions?: ValidationOptions,
) {
  return (object: object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName,
      options: validationOptions,
      constraints: [totalAmountProperty],
      validator: IsValidSpinnerAssignmentSetConstraint,
    });
  };
}
