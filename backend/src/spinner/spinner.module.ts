import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SpinnerService } from './spinner.service';
import { SpinnerExpirationScheduler } from './spinner-expiration.scheduler';
import { SpinnerController } from './spinner.controller';
import { SpinnerColorController } from './spinner-color.controller';
import { SelectedSpinnerValueController } from './selected-spinner-value.controller';
import { SelectedSpinnerValueService } from './selected-spinner-value.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  SelectedSpinnerValue,
  Spinner,
  SpinnerColor,
  SpinnerColorAssignment,
} from '../database/entities';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([
      Spinner,
      SpinnerColor,
      SpinnerColorAssignment,
      SelectedSpinnerValue,
    ]),
  ],
  controllers: [
    SpinnerController,
    SpinnerColorController,
    SelectedSpinnerValueController,
  ],
  providers: [
    SpinnerService,
    SelectedSpinnerValueService,
    SpinnerExpirationScheduler,
  ],
  exports: [SpinnerService, SelectedSpinnerValueService],
})
export class SpinnerModule {}
