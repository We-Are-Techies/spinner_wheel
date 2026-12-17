import { SpinnerExpirationScheduler } from './spinner-expiration.scheduler';
import { SpinnerService } from './spinner.service';

describe('SpinnerExpirationScheduler', () => {
  const buildScheduler = () => {
    const spinnerService = {
      deactivateExpiredSpinners: jest.fn().mockResolvedValue(0),
    } as unknown as SpinnerService & {
      deactivateExpiredSpinners: jest.Mock;
    };
    return {
      scheduler: new SpinnerExpirationScheduler(spinnerService),
      spinnerService,
    };
  };

  it('runs a sweep when the application bootstraps', async () => {
    const { scheduler, spinnerService } = buildScheduler();
    spinnerService.deactivateExpiredSpinners.mockResolvedValue(2);

    scheduler.onApplicationBootstrap();
    // Let the fire-and-forget bootstrap sweep settle.
    await Promise.resolve();
    await Promise.resolve();

    expect(spinnerService.deactivateExpiredSpinners).toHaveBeenCalledTimes(1);
  });

  it('runs a sweep on each cron tick and returns the affected count', async () => {
    const { scheduler, spinnerService } = buildScheduler();
    spinnerService.deactivateExpiredSpinners.mockResolvedValue(3);

    await expect(scheduler.handleCron()).resolves.toBeUndefined();
    expect(spinnerService.deactivateExpiredSpinners).toHaveBeenCalledTimes(1);
  });

  it('skips overlapping sweeps while one is already running', async () => {
    const { scheduler, spinnerService } = buildScheduler();
    let resolveSweep: (value: number) => void = () => undefined;
    spinnerService.deactivateExpiredSpinners.mockImplementation(
      () =>
        new Promise<number>((resolve) => {
          resolveSweep = resolve;
        }),
    );

    const first = scheduler.runExpirationSweep();
    const second = scheduler.runExpirationSweep();

    await expect(second).resolves.toBe(0);
    expect(spinnerService.deactivateExpiredSpinners).toHaveBeenCalledTimes(1);

    resolveSweep(1);
    await expect(first).resolves.toBe(1);
  });

  it('swallows sweep errors so the scheduler keeps running', async () => {
    const { scheduler, spinnerService } = buildScheduler();
    spinnerService.deactivateExpiredSpinners.mockRejectedValueOnce(
      new Error('database unavailable'),
    );

    await expect(scheduler.runExpirationSweep()).resolves.toBe(0);
    await expect(scheduler.runExpirationSweep()).resolves.toBe(0);
    expect(spinnerService.deactivateExpiredSpinners).toHaveBeenCalledTimes(2);
  });
});
