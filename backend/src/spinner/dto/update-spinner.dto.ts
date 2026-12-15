import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { SpinnerColorAssignmentDto } from './spinner-color-assignment.dto';
import {
  IsValidSpinnerAssignmentSet,
  SPINNER_TIME_PATTERN,
} from './spinner-assignment.validator';

export class UpdateSpinnerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @IsOptional()
  spinnerName?: string;

  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @IsPositive()
  @IsOptional()
  totalAmount?: number;

  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'startDate must use YYYY-MM-DD format',
  })
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'endDate must use YYYY-MM-DD format',
  })
  @IsOptional()
  endDate?: string;

  @IsString()
  @Matches(SPINNER_TIME_PATTERN, {
    message: 'startTime must use HH:mm or HH:mm:ss format',
  })
  @IsOptional()
  startTime?: string;

  @IsString()
  @Matches(SPINNER_TIME_PATTERN, {
    message: 'endTime must use HH:mm or HH:mm:ss format',
  })
  @IsOptional()
  endTime?: string;

  @IsBoolean()
  @IsOptional()
  activeStatus?: boolean;

  @IsArray()
  @ArrayMinSize(7)
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => SpinnerColorAssignmentDto)
  @IsValidSpinnerAssignmentSet()
  @IsOptional()
  colorAssignments?: SpinnerColorAssignmentDto[];
}
