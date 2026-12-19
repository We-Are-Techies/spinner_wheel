import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import {
  Spinner,
  SpinnerColor,
  SpinnerColorAssignment,
} from '../database/entities';
import { SpinnerService } from './spinner.service';
import { SpinnerColorAssignmentDto } from './dto/spinner-color-assignment.dto';

const buildAssignmentDtos = (): SpinnerColorAssignmentDto[] =>
  Array.from({ length: 7 }, (_, index) => ({
    colorId: index + 1,
    amount: 10,
    position: index + 1,
    isWinningColor: index === 0,
  }));

const buildColors = (): SpinnerColor[] =>
  Array.from({ length: 7 }, (_, index) => ({
    id: index + 1,
    colorName: `Color ${index + 1}`,
    colorSlug: `color-${index + 1}`,
    hexCode: '#123456',
  })) as SpinnerColor[];

const buildAssignments = (): SpinnerColorAssignment[] =>
  buildAssignmentDtos().map((assignment, index) => ({
    id: index + 1,
    spinnerId: 42,
    colorId: assignment.colorId,
    amount: assignment.amount,
    position: assignment.position,
    isWinningColor: assignment.isWinningColor,
    color: buildColors()[index],
  }));

type SpinnerUpdateMock = jest.MockedFunction<
  (id: number, updates: Partial<Spinner>) => Promise<unknown>
>;

type AssignmentSaveMock = jest.MockedFunction<
  (assignments: unknown[]) => Promise<unknown>
>;

const buildSpinner = (overrides: Partial<Spinner> = {}): Spinner =>
  ({
    id: 42,
    spinnerName: 'Lucky Seven',
    totalAmount: 70,
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    startTime: '09:00',
    endTime: '17:00',
    userId: 5,
    activeStatus: true,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    colorAssignments: buildAssignments(),
    ...overrides,
  }) as Spinner;

describe('SpinnerService', () => {
  let service: SpinnerService;
  let dataSource: { transaction: jest.Mock };
  let manager: { getRepository: jest.Mock };
  let spinnerRepository: {
    createQueryBuilder: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    update: SpinnerUpdateMock;
  };
  let assignmentRepository: {
    create: jest.Mock;
    save: AssignmentSaveMock;
    delete: jest.Mock;
  };
  let colorRepository: { findBy: jest.Mock };
  let spinnerQueryBuilder: {
    leftJoinAndSelect: jest.Mock;
    where: jest.Mock;
    andWhere: jest.Mock;
    update: jest.Mock;
    set: jest.Mock;
    execute: jest.Mock;
    orderBy: jest.Mock;
    addOrderBy: jest.Mock;
    getOne: jest.Mock;
    getMany: jest.Mock;
  };

  beforeEach(async () => {
    spinnerQueryBuilder = {
      leftJoinAndSelect: jest.fn(),
      where: jest.fn(),
      andWhere: jest.fn(),
      update: jest.fn(),
      set: jest.fn(),
      execute: jest.fn().mockResolvedValue({ affected: 0 }),
      orderBy: jest.fn(),
      addOrderBy: jest.fn(),
      getOne: jest.fn().mockResolvedValue(buildSpinner()),
      getMany: jest.fn().mockResolvedValue([buildSpinner()]),
    };
    spinnerQueryBuilder.leftJoinAndSelect.mockReturnThis();
    spinnerQueryBuilder.where.mockReturnThis();
    spinnerQueryBuilder.andWhere.mockReturnThis();
    spinnerQueryBuilder.update.mockReturnThis();
    spinnerQueryBuilder.set.mockReturnThis();
    spinnerQueryBuilder.orderBy.mockReturnThis();
    spinnerQueryBuilder.addOrderBy.mockReturnThis();

    spinnerRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(spinnerQueryBuilder),
      create: jest.fn().mockImplementation((input: unknown) => input),
      save: jest
        .fn()
        .mockImplementation((input: Partial<Spinner>) =>
          Promise.resolve({ ...input, id: 42 }),
        ),
      findOne: jest.fn().mockResolvedValue(buildSpinner()),
      update: jest.fn() as SpinnerUpdateMock,
    };
    spinnerRepository.update.mockResolvedValue(undefined);
    assignmentRepository = {
      create: jest.fn().mockImplementation((input: unknown) => input),
      save: jest.fn() as AssignmentSaveMock,
      delete: jest.fn().mockResolvedValue({ affected: 7 }),
    };
    assignmentRepository.save.mockImplementation((assignments) =>
      Promise.resolve(assignments),
    );
    colorRepository = {
      findBy: jest.fn().mockResolvedValue(buildColors()),
    };
    manager = {
      getRepository: jest.fn().mockImplementation((entity: unknown) => {
        if (entity === Spinner) {
          return spinnerRepository;
        }
        if (entity === SpinnerColorAssignment) {
          return assignmentRepository;
        }
        if (entity === SpinnerColor) {
          return colorRepository;
        }
        throw new Error('Unexpected repository');
      }),
    };
    dataSource = {
      transaction: jest
        .fn()
        .mockImplementation(
          (callback: (entityManager: unknown) => Promise<unknown>) =>
            callback(manager),
        ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SpinnerService,
        {
          provide: getRepositoryToken(Spinner),
          useValue: spinnerRepository,
        },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get<SpinnerService>(SpinnerService);
  });

  it('creates a spinner with seven assignments and the authenticated creator', async () => {
    const result = await service.create(
      {
        spinnerName: '  Lucky Seven  ',
        totalAmount: 70,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        startTime: '09:00',
        endTime: '17:00',
        colorAssignments: buildAssignmentDtos(),
      },
      5,
    );

    expect(colorRepository.findBy).toHaveBeenCalledTimes(1);
    expect(spinnerRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        spinnerName: 'Lucky Seven',
        totalAmount: 70,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        startTime: '09:00:00',
        endTime: '17:00:00',
        userId: 5,
        activeStatus: true,
      }),
    );
    expect(assignmentRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          spinnerId: 42,
          colorId: 1,
          amount: 10,
        }),
      ]),
    );
    expect(assignmentRepository.save.mock.calls[0][0]).toHaveLength(7);
    expect(result.userId).toBe(5);
    expect(result.startTime).toBe('09:00:00');
    expect(result.endTime).toBe('17:00:00');
    expect(result.colorAssignments[0].isWinningColor).toBe(true);
    expect(result.colorAssignments[0].amount).toBe(10);
    expect(result).not.toHaveProperty('baseAmount');
    expect(result).not.toHaveProperty('setAmount');
  });

  it('rejects assignment sets that are not exactly seven colors', async () => {
    await expect(
      service.create(
        {
          spinnerName: 'Lucky Seven',
          totalAmount: 60,
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          colorAssignments: buildAssignmentDtos().slice(0, 6),
        },
        5,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('rejects colors that do not exist before creating the spinner', async () => {
    colorRepository.findBy.mockResolvedValueOnce(buildColors().slice(0, 6));

    await expect(
      service.create(
        {
          spinnerName: 'Lucky Seven',
          totalAmount: 70,
          startDate: '2026-01-01',
          endDate: '2026-12-31',
          colorAssignments: buildAssignmentDtos(),
        },
        5,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(spinnerRepository.save).not.toHaveBeenCalled();
    expect(assignmentRepository.save).not.toHaveBeenCalled();
  });

  it('rejects an inverted time range on the same day', async () => {
    await expect(
      service.create(
        {
          spinnerName: 'Lucky Seven',
          totalAmount: 70,
          startDate: '2026-01-01',
          endDate: '2026-01-01',
          startTime: '18:00',
          endTime: '09:00',
          colorAssignments: buildAssignmentDtos(),
        },
        5,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('rejects an inverted date range', async () => {
    await expect(
      service.create(
        {
          spinnerName: 'Lucky Seven',
          totalAmount: 70,
          startDate: '2026-12-31',
          endDate: '2026-01-01',
          colorAssignments: buildAssignmentDtos(),
        },
        5,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('returns public spinners without winner flags or creator identifiers', async () => {
    const result = await service.findAllAvailable();

    expect(result).toHaveLength(1);
    expect(result[0]).not.toHaveProperty('userId');
    expect(result[0]).not.toHaveProperty('deletedById');
    expect(result[0].colorAssignments[0]).not.toHaveProperty('isWinningColor');
  });

  it('returns winner flags and creator identifiers to admins', async () => {
    const result = await service.findAllForAdmin();

    expect(result[0].userId).toBe(5);
    expect(result[0].colorAssignments[0].isWinningColor).toBe(true);
  });

  it('replaces assignments and updates scalar fields in one transaction', async () => {
    spinnerQueryBuilder.getOne
      .mockResolvedValueOnce(buildSpinner())
      .mockResolvedValueOnce(buildSpinner({ spinnerName: 'Updated Spinner' }));

    const result = await service.update(42, {
      spinnerName: 'Updated Spinner',
      colorAssignments: buildAssignmentDtos(),
    });

    expect(spinnerRepository.update).toHaveBeenCalledWith(42, {
      spinnerName: 'Updated Spinner',
    });
    expect(assignmentRepository.delete).toHaveBeenCalledWith({
      spinnerId: 42,
    });
    expect(assignmentRepository.save.mock.calls[0][0]).toHaveLength(7);
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(result.spinnerName).toBe('Updated Spinner');
  });

  it('normalizes stored times when validating partial updates', async () => {
    const storedSpinner = buildSpinner({
      startTime: '09:00:00',
      endTime: '17:00:00',
    });
    spinnerQueryBuilder.getOne
      .mockResolvedValueOnce(storedSpinner)
      .mockResolvedValueOnce(storedSpinner);

    const result = await service.update(42, {
      colorAssignments: buildAssignmentDtos(),
    });

    expect(spinnerRepository.update).not.toHaveBeenCalled();
    expect(result.startTime).toBe('09:00:00');
    expect(result.endTime).toBe('17:00:00');
  });

  it('updates start and end times for an existing spinner', async () => {
    spinnerQueryBuilder.getOne
      .mockResolvedValueOnce(buildSpinner())
      .mockResolvedValueOnce(
        buildSpinner({ startTime: '10:30', endTime: '20:45' }),
      );

    const result = await service.update(42, {
      startTime: '10:30',
      endTime: '20:45',
    });

    expect(spinnerRepository.update).toHaveBeenCalledWith(42, {
      startTime: '10:30:00',
      endTime: '20:45:00',
    });
    expect(result.startTime).toBe('10:30:00');
    expect(result.endTime).toBe('20:45:00');
  });

  it('rejects a total that does not match the existing assignments', async () => {
    await expect(
      service.update(42, { totalAmount: 71 }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(spinnerRepository.update).not.toHaveBeenCalled();
  });

  it('rejects updates for missing spinners', async () => {
    spinnerQueryBuilder.getOne.mockResolvedValueOnce(null);

    await expect(
      service.update(999, { spinnerName: 'Missing' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('soft deletes a spinner and records who deleted it', async () => {
    const result = await service.softDelete(42, 5);

    expect(spinnerRepository.update).toHaveBeenCalledTimes(1);
    const [spinnerId, updates] = spinnerRepository.update.mock.calls[0];
    expect(spinnerId).toBe(42);
    expect(updates.deletedById).toBe(5);
    expect(updates.activeStatus).toBe(false);
    expect(updates.deletedAt).toBeInstanceOf(Date);
    expect(result.id).toBe(42);
    expect(result.deletedById).toBe(5);
  });

  it('rejects deleting a missing spinner', async () => {
    spinnerRepository.findOne.mockResolvedValueOnce(null);

    await expect(service.softDelete(999, 5)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(spinnerRepository.update).not.toHaveBeenCalled();
  });

  it('updates active status without deleting the spinner', async () => {
    spinnerQueryBuilder.getOne.mockResolvedValueOnce(
      buildSpinner({ activeStatus: false }),
    );

    const result = await service.updateStatus(42, false);

    expect(spinnerRepository.update).toHaveBeenCalledWith(42, {
      activeStatus: false,
    });
    expect(result.activeStatus).toBe(false);
  });

  describe('automatic expiration', () => {
    it('persists inactive status only for active, non-deleted spinners past their end (Asia/Kolkata)', async () => {
      spinnerQueryBuilder.execute.mockResolvedValueOnce({ affected: 2 });

      // 2026-06-15T11:30:00Z is 17:00:00 in Asia/Kolkata.
      const affected = await service.deactivateExpiredSpinners(
        new Date('2026-06-15T11:30:00.000Z'),
      );

      expect(affected).toBe(2);
      // Regression guard: an UPDATE has no range-table alias in PostgreSQL,
      // so the builder must not be created with the SELECT-style 'spinner'
      // alias and no condition may reference it.
      expect(spinnerRepository.createQueryBuilder).toHaveBeenCalledWith();
      expect(spinnerQueryBuilder.update).toHaveBeenCalledWith(Spinner);
      expect(spinnerQueryBuilder.set).toHaveBeenCalledWith({
        activeStatus: false,
      });
      expect(spinnerQueryBuilder.where).toHaveBeenCalledWith(
        'active_status = :activeStatus',
        { activeStatus: true },
      );
      expect(spinnerQueryBuilder.andWhere).toHaveBeenCalledWith(
        'deleted_at IS NULL',
      );
      // Only active, non-deleted spinners whose end date/time (Asia/Kolkata,
      // to the second) has passed match; future end dates, same-day end
      // times still ahead, same-day null end times, and null end dates do not.
      expect(spinnerQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(end_date < :today OR (end_date = :today AND end_time IS NOT NULL AND end_time <= :nowTime))',
        { today: '2026-06-15', nowTime: '17:00:00' },
      );
      const expirationConditions = [
        ...(spinnerQueryBuilder.where.mock.calls as Array<[string, unknown]>),
        ...(spinnerQueryBuilder.andWhere.mock.calls as Array<
          [string, unknown]
        >),
      ].map(([condition]) => condition);
      expect(
        expirationConditions.some((condition) =>
          condition.includes('spinner.'),
        ),
      ).toBe(false);
    });

    it('rejects manually activating an expired spinner', async () => {
      spinnerRepository.findOne.mockResolvedValueOnce(
        buildSpinner({
          activeStatus: false,
          startDate: '2000-01-01',
          endDate: '2000-01-02',
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      );

      await expect(service.updateStatus(42, true)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(spinnerRepository.update).not.toHaveBeenCalled();
    });

    it('rejects creating an already-expired spinner with active status enabled', async () => {
      await expect(
        service.create(
          {
            spinnerName: 'Expired Spinner',
            totalAmount: 70,
            startDate: '2000-01-01',
            endDate: '2000-01-02',
            startTime: '09:00',
            endTime: '17:00',
            colorAssignments: buildAssignmentDtos(),
          },
          5,
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(dataSource.transaction).not.toHaveBeenCalled();
      expect(spinnerRepository.save).not.toHaveBeenCalled();
    });

    it('allows creating an already-expired spinner while inactive', async () => {
      await service.create(
        {
          spinnerName: 'Expired Spinner',
          totalAmount: 70,
          startDate: '2000-01-01',
          endDate: '2000-01-02',
          startTime: '09:00',
          endTime: '17:00',
          activeStatus: false,
          colorAssignments: buildAssignmentDtos(),
        },
        5,
      );

      expect(spinnerRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          activeStatus: false,
          endDate: '2000-01-02',
        }),
      );
    });

    it('rejects activating an expired spinner through the general update path', async () => {
      spinnerQueryBuilder.getOne.mockResolvedValueOnce(
        buildSpinner({
          activeStatus: false,
          startDate: '2000-01-01',
          endDate: '2000-01-02',
          startTime: '09:00:00',
          endTime: '17:00:00',
        }),
      );

      await expect(
        service.update(42, { activeStatus: true }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(spinnerRepository.update).not.toHaveBeenCalled();
    });

    it('allows activating through update when the end date is extended into the future', async () => {
      spinnerQueryBuilder.getOne
        .mockResolvedValueOnce(
          buildSpinner({
            activeStatus: false,
            startDate: '2000-01-01',
            endDate: '2000-01-02',
            startTime: '09:00:00',
            endTime: '17:00:00',
          }),
        )
        .mockResolvedValueOnce(
          buildSpinner({ activeStatus: true, endDate: '2999-01-02' }),
        );

      const result = await service.update(42, {
        activeStatus: true,
        endDate: '2999-01-02',
      });

      expect(spinnerRepository.update).toHaveBeenCalledWith(
        42,
        expect.objectContaining({ activeStatus: true, endDate: '2999-01-02' }),
      );
      expect(result.activeStatus).toBe(true);
    });

    it('preserves seconds when updating stored times', async () => {
      spinnerQueryBuilder.getOne
        .mockResolvedValueOnce(
          buildSpinner({ startTime: '09:00:30', endTime: '17:00:30' }),
        )
        .mockResolvedValueOnce(
          buildSpinner({ startTime: '09:00:30', endTime: '18:30:45' }),
        );

      const result = await service.update(42, { endTime: '18:30:45' });

      expect(spinnerRepository.update).toHaveBeenCalledWith(42, {
        endTime: '18:30:45',
      });
      expect(result.startTime).toBe('09:00:30');
      expect(result.endTime).toBe('18:30:45');
    });

    it('sweeps expired spinners before returning the public listing', async () => {
      spinnerQueryBuilder.execute.mockResolvedValueOnce({ affected: 1 });

      await service.findAllAvailable();

      expect(spinnerQueryBuilder.execute).toHaveBeenCalledTimes(1);
      const endFilterCall = (
        spinnerQueryBuilder.andWhere.mock.calls as Array<[string, unknown]>
      ).find(([condition]) => condition.includes('endTime > :nowTimeEnd'));
      expect(endFilterCall).toBeDefined();
      const params = endFilterCall?.[1] as Record<string, unknown>;
      expect(typeof params.todayEnd).toBe('string');
      expect(typeof params.nowTimeEnd).toBe('string');
    });

    it('sweeps expired spinners before returning the admin listing', async () => {
      spinnerQueryBuilder.execute.mockResolvedValueOnce({ affected: 1 });

      await service.findAllForAdmin();

      expect(spinnerQueryBuilder.execute).toHaveBeenCalledTimes(1);
    });
  });
});
