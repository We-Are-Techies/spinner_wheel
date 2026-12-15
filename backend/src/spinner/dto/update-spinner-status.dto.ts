import { IsBoolean } from 'class-validator';

export class UpdateSpinnerStatusDto {
  @IsBoolean()
  activeStatus: boolean;
}
