import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsUUID,
  Min,
} from 'class-validator';

export class CreatePurchaseDto {
  @IsInt()
  @Min(1)
  spinnerId: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(7)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  selectedColorIds: number[];

  @IsOptional()
  @IsUUID()
  idempotencyKey?: string;
}
