import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import {
  SelectedSpinnerValue,
  Spinner,
  SpinnerColor,
  SpinnerColorAssignment,
  UserPurchase,
} from '../database/entities';
import { SelectedSpinnerValueService } from './selected-spinner-value.service';

const amountByColorId: Record<number, number> = {
  1: 5,
  2: 10,
  3: 15,
  4: 20,
  5: 10,
  6: 20,
  7: 20,
};

const buildColor = (id: number): SpinnerColor =>
  ({
    id,
    colorName: `Color ${id}`,
    colorSlug: `color-${id}`,
    hexCode: '#123456',
  }) as SpinnerColor;

const buildAssignments = (): SpinnerColorAssignment[] =>
  Array.from({ length: 7 }, (_, index) => {
    const colorId = index + 1;
    return {
      id: colorId,
      spinnerId: 7,
      colorId,
      amount: amountByColorId[colorId],
      position: colorId,
      isWinningColor: colorId === 4,
      color: buildColor(colorId),
    } as SpinnerColorAssignment;
  });

const buildSpinner = (overrides: Partial<Spinner> = {}): Spinner =>
  ({
    id: 7,
    spinnerName: 'Lucky Seven',
    totalAmount: 100,
    startDate: null,
    endDate: null,
    startTime: null,
    endTime: null,
    userId: 1,
    activeStatus: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    colorAssignments: buildAssignments(),
    ...overrides,
  }) as Spinner;

describe('SelectedSpinnerValueService', () => {
  let service: SelectedSpinnerValueService;
  let dataSource: { transaction: jest.Mock; getRepository: jest.Mock };
  let spinnerRepository: { update: jest.Mock };
  let manager: { getRepository: jest.Mock };
  let spinnerQueryBuilder: {
    leftJoinAndSelect: jest.Mock;
    where: jest.Mock;
    andWhere: jest.Mock;
    orderBy: jest.Mock;
    getOne: jest.Mock;
  };
  let historyRepository: {
    create: jest.Mock;
    save: jest.Mock;
  };

  beforeEach(async () => {
    spinnerQueryBuilder = {
      leftJoinAndSelect: jest.fn(),
      where: jest.fn(),
      andWhere: jest.fn(),
      orderBy: jest.fn(),
      getOne: jest.fn().mockResolvedValue(buildSpinner()),
    };
    spinnerQueryBuilder.leftJoinAndSelect.mockReturnThis();
    spinnerQueryBuilder.where.mockReturnThis();
    spinnerQueryBuilder.andWhere.mockReturnThis();
    spinnerQueryBuilder.orderBy.mockReturnThis();

    historyRepository = {
      create: jest.fn().mockImplementation((input: unknown) => input),
      save: jest
        .fn()
        .mockImplementation((entries: Array<Record<string, unknown>>) =>
          Promise.resolve(
            entries.map((entry, index) => ({ ...entry, id: index + 1 })),
          ),
        ),
    };

    manager = {
      getRepository: jest.fn().mockImplementation((entity: unknown) => {
        if (entity === Spinner) {
          return {
            createQueryBuilder: jest.fn().mockReturnValue(spinnerQueryBuilder),
          };
        }
        if (entity === SelectedSpinnerValue) {
          return historyRepository;
        }
        throw new Error('Unexpected repository');
      }),
    };

    spinnerRepository = {
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    dataSource = {
      transaction: jest
        .fn()
        .mockImplementation(
          (callback: (entityManager: unknown) => Promise<unknown>) =>
            callback(manager),
        ),
      getRepository: jest.fn().mockReturnValue(spinnerRepository),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SelectedSpinnerValueService,
        {
          provide: getRepositoryToken(SelectedSpinnerValue),
          useValue: { createQueryBuilder: jest.fn() },
        },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get<SelectedSpinnerValueService>(
      SelectedSpinnerValueService,
    );
  });

  it('derives amounts and the winning result from spinner assignments', async () => {
    const result = await service.create(99, {
      spinnerId: 7,
      selectedColorIds: [2, 4],
    });

    expect(result.spinGroupId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(result.spinnerId).toBe(7);
    expect(result.winningColorId).toBe(4);
    expect(result.winningColor?.id).toBe(4);
    expect(result.winningAmount).toBe(60);
    expect(result.isWinner).toBe(true);
    expect(result.selections.map((selection) => selection.amount)).toEqual([
      10, 20,
    ]);
    expect(result.selections.map((selection) => selection.position)).toEqual([
      2, 4,
    ]);
    expect(
      result.selections.filter((selection) => selection.isWinningResult),
    ).toHaveLength(1);
    expect(result.selections[1].isWinningResult).toBe(true);

    expect(historyRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 99,
        spinnerId: 7,
        selectedColor: 2,
        amount: '10.00',
        winningPrizeAmount: 60,
        purchaseId: null,
      }),
    );
    expect(historyRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 99,
        spinnerId: 7,
        selectedColor: 4,
        amount: '20.00',
        winningColorId: 4,
        winningPrizeAmount: 60,
        isWinningResult: true,
      }),
    );
  });

  it('computes the purchase total and links history to a purchase', async () => {
    const prepared = await service.prepareSpin(
      manager as unknown as EntityManager,
      7,
      [2, 4],
    );

    expect(prepared.totalAmount).toBe(30);
    expect(prepared.isWinner).toBe(true);

    await service.persistSpin(
      manager as unknown as EntityManager,
      99,
      prepared,
      { id: 55 } as UserPurchase,
    );

    expect(historyRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        purchaseId: 55,
        amount: '10.00',
      }),
    );
    expect(historyRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        purchaseId: 55,
        winningPrizeAmount: 60,
        isWinningResult: true,
      }),
    );
  });

  it('records a loss when the user did not select the winning color', async () => {
    const result = await service.create(99, {
      spinnerId: 7,
      selectedColorIds: [1, 2],
    });

    expect(result.isWinner).toBe(false);
    expect(result.winningColorId).toBe(4);
    expect(result.winningAmount).toBe(60);
    expect(
      result.selections.some((selection) => selection.isWinningResult),
    ).toBe(false);
    expect(historyRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ winningColorId: 4 })]),
    );
  });

  it('rejects colors that are not assigned to the spinner', async () => {
    await expect(
      service.create(99, { spinnerId: 7, selectedColorIds: [8] }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(historyRepository.save).not.toHaveBeenCalled();
  });

  it('rejects spins for inactive spinners', async () => {
    spinnerQueryBuilder.getOne.mockResolvedValueOnce(
      buildSpinner({ activeStatus: false }),
    );

    await expect(
      service.create(99, { spinnerId: 7, selectedColorIds: [1] }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(historyRepository.save).not.toHaveBeenCalled();
  });

  it('rejects spins outside the configured date range', async () => {
    spinnerQueryBuilder.getOne.mockResolvedValueOnce(
      buildSpinner({
        startDate: '2000-01-01',
        endDate: '2000-12-31',
      }),
    );

    await expect(
      service.create(99, { spinnerId: 7, selectedColorIds: [1] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  describe('time window availability (Asia/Kolkata)', () => {
    // Schedule below is 2026-06-15 09:00–17:00 Asia/Kolkata, which is
    // 03:30–11:30 UTC. Instants in these tests are UTC equivalents.
    const scheduledSpinner = () =>
      buildSpinner({
        startDate: '2026-06-15',
        endDate: '2026-06-15',
        startTime: '09:00',
        endTime: '17:00',
      });

    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('rejects spins before the configured start time', async () => {
      // 08:59 IST
      jest.setSystemTime(new Date('2026-06-15T03:29:00.000Z'));
      spinnerQueryBuilder.getOne.mockResolvedValueOnce(scheduledSpinner());

      await expect(
        service.create(99, { spinnerId: 7, selectedColorIds: [1] }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(historyRepository.save).not.toHaveBeenCalled();
    });

    it('accepts spins inside the configured time window', async () => {
      // 12:00 IST
      jest.setSystemTime(new Date('2026-06-15T06:30:00.000Z'));
      spinnerQueryBuilder.getOne.mockResolvedValueOnce(scheduledSpinner());

      const result = await service.create(99, {
        spinnerId: 7,
        selectedColorIds: [1],
      });

      expect(result.spinnerId).toBe(7);
      expect(historyRepository.save).toHaveBeenCalledTimes(1);
    });

    it('rejects spins after the configured end time', async () => {
      // 17:01 IST
      jest.setSystemTime(new Date('2026-06-15T11:31:00.000Z'));
      spinnerQueryBuilder.getOne.mockResolvedValueOnce(scheduledSpinner());

      await expect(
        service.create(99, { spinnerId: 7, selectedColorIds: [1] }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(historyRepository.save).not.toHaveBeenCalled();
    });

    it('rejects spins exactly at the end time and persists inactive status', async () => {
      // Exactly 17:00:00 IST
      jest.setSystemTime(new Date('2026-06-15T11:30:00.000Z'));
      spinnerQueryBuilder.getOne.mockResolvedValueOnce(scheduledSpinner());

      await expect(
        service.create(99, { spinnerId: 7, selectedColorIds: [1] }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(spinnerRepository.update).toHaveBeenCalledWith(7, {
        activeStatus: false,
      });
      expect(historyRepository.save).not.toHaveBeenCalled();
    });

    it('rejects spins seconds past the end time', async () => {
      // 17:00:30 IST
      jest.setSystemTime(new Date('2026-06-15T11:30:30.000Z'));
      spinnerQueryBuilder.getOne.mockResolvedValueOnce(scheduledSpinner());

      await expect(
        service.create(99, { spinnerId: 7, selectedColorIds: [1] }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(spinnerRepository.update).toHaveBeenCalledWith(7, {
        activeStatus: false,
      });
      expect(historyRepository.save).not.toHaveBeenCalled();
    });
  });

  it('rejects a spinner that does not have exactly seven assignments', async () => {
    const assignments = buildAssignments().slice(0, 6);
    spinnerQueryBuilder.getOne.mockResolvedValueOnce(
      buildSpinner({ colorAssignments: assignments }),
    );

    await expect(
      service.create(99, { spinnerId: 7, selectedColorIds: [1] }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a spinner without exactly one winning color', async () => {
    const assignments = buildAssignments().map((assignment) => ({
      ...assignment,
      isWinningColor: false,
    }));
    spinnerQueryBuilder.getOne.mockResolvedValueOnce(
      buildSpinner({ colorAssignments: assignments }),
    );

    await expect(
      service.create(99, { spinnerId: 7, selectedColorIds: [1] }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('rejects a missing spinner', async () => {
    spinnerQueryBuilder.getOne.mockResolvedValueOnce(null);

    await expect(
      service.create(99, { spinnerId: 999, selectedColorIds: [1] }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('records a bulk spin request in a single transaction', async () => {
    const result = await service.createMany(99, [
      { spinnerId: 7, selectedColorIds: [1] },
      { spinnerId: 7, selectedColorIds: [2] },
    ]);

    expect(result.count).toBe(2);
    expect(result.results[0].spinGroupId).not.toBe(
      result.results[1].spinGroupId,
    );
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(historyRepository.save).toHaveBeenCalledTimes(2);
  });

  it('rejects duplicate selected colors', async () => {
    await expect(
      service.create(99, {
        spinnerId: 7,
        selectedColorIds: [1, 1],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
