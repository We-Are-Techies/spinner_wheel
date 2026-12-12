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
import { IsValidSpinnerAssignmentSet } from './spinner-assignment.validator';

export class CreateSpinnerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  spinnerName: string;

  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @IsPositive()
  totalAmount: number;

  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'startDate must use YYYY-MM-DD format',
  })
  startDate: string;

  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'endDate must use YYYY-MM-DD format',
  })
  endDate: string;

  @IsBoolean()
  @IsOptional()
  activeStatus?: boolean;

  @IsArray()
  @ArrayMinSize(7)
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => SpinnerColorAssignmentDto)
  @IsValidSpinnerAssignmentSet()
  colorAssignments: SpinnerColorAssignmentDto[];
}
