import { IsBoolean, IsInt, IsNumber, Max, Min } from 'class-validator';
import { SPINNER_COLOR_COUNT } from './spinner-assignment.validator';

export class SpinnerColorAssignmentDto {
  @IsInt()
  @Min(1)
  colorId: number;

  @IsNumber({ maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false })
  @Min(0)
  amount: number;

  @IsInt()
  @Min(1)
  @Max(SPINNER_COLOR_COUNT)
  position: number;

  @IsBoolean()
  isWinningColor: boolean;
}
