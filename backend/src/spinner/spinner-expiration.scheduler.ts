import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SpinnerService } from './spinner.service';

@Injectable()
export class SpinnerExpirationScheduler implements OnApplicationBootstrap {
  private readonly logger = new Logger(SpinnerExpirationScheduler.name);
  private running = false;

  constructor(private readonly spinnerService: SpinnerService) {}

  onApplicationBootstrap(): void {
    void this.runExpirationSweep();
  }

  @Cron(CronExpression.EVERY_30_SECONDS, { name: 'spinner-expiration' })
  async handleCron(): Promise<void> {
    await this.runExpirationSweep();
  }

  async runExpirationSweep(): Promise<number> {
    if (this.running) {
      return 0;
    }
    this.running = true;
    try {
      const affected = await this.spinnerService.deactivateExpiredSpinners();
      if (affected > 0) {
        this.logger.log(`Deactivated ${affected} expired spinner(s)`);
      }
      return affected;
    } catch (error) {
      this.logger.error(
        'Failed to deactivate expired spinners',
        error instanceof Error ? error.stack : String(error),
      );
      return 0;
    } finally {
      this.running = false;
    }
  }
}
