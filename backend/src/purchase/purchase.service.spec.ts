import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { UserPurchase } from '../database/entities';
import { SelectedSpinnerValueService } from '../spinner/selected-spinner-value.service';
import { PurchaseService } from './purchase.service';

interface QueryBuilderMock {
  leftJoinAndSelect: jest.Mock;
  where: jest.Mock;
  andWhere: jest.Mock;
  orderBy: jest.Mock;
  addOrderBy: jest.Mock;
  getOne: jest.Mock;
  getOneOrFail: jest.Mock;
  getMany: jest.Mock;
}

const buildColor = (id: number, name: string, hexCode: string) => ({
  id,
  colorName: name,
  colorSlug: `color-${id}`,
  hexCode,
});

const buildPurchase = (overrides: Record<string, unknown> = {}) =>
  ({
    id: 12,
    userId: 5,
    spinnerId: 7,
    status: 'pending',
    totalAmount: 30,
    currency: 'INR',
    paymentReference: null,
    paidAt: null,
    createdAt: new Date('2026-12-19T10:00:00.000Z'),
    deletedAt: null,
    spinner: {
      id: 7,
      spinnerName: 'Lucky Seven',
      startDate: null,
      endDate: null,
      startTime: null,
      endTime: null,
      activeStatus: true,
    },
    values: [
      {
        id: 31,
        selectedColor: 2,
        amount: '10.00',
        winningPrizeAmount: 60,
        winningColorId: 4,
        isWinningResult: false,
        color: buildColor(2, 'Orange', '#FF9500'),
        winningColor: null,
      },
      {
        id: 32,
        selectedColor: 4,
        amount: '20.00',
        winningPrizeAmount: 60,
        winningColorId: 4,
        isWinningResult: true,
        color: buildColor(4, 'Green', '#4CD964'),
        winningColor: buildColor(4, 'Green', '#4CD964'),
      },
    ],
    ...overrides,
  }) as unknown as UserPurchase;

describe('PurchaseService', () => {
  let service: PurchaseService;
  let purchaseRepository: {
    createQueryBuilder: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let getOne: jest.Mock;
  let getOneOrFail: jest.Mock;
  let getMany: jest.Mock;
  let dataSource: { transaction: jest.Mock };
  let spins: { prepareSpin: jest.Mock; persistSpin: jest.Mock };
  let manager: { getRepository: jest.Mock };

  const buildQueryBuilder = (): QueryBuilderMock => {
    const builder = {
      leftJoinAndSelect: jest.fn(),
      where: jest.fn(),
      andWhere: jest.fn(),
      orderBy: jest.fn(),
      addOrderBy: jest.fn(),
      getOne,
      getOneOrFail,
      getMany,
    };
    builder.leftJoinAndSelect.mockReturnThis();
    builder.where.mockReturnThis();
    builder.andWhere.mockReturnThis();
    builder.orderBy.mockReturnThis();
    builder.addOrderBy.mockReturnThis();
    return builder;
  };

  beforeEach(async () => {
    getOne = jest.fn().mockResolvedValue(null);
    getOneOrFail = jest.fn().mockResolvedValue(buildPurchase());
    getMany = jest.fn().mockResolvedValue([buildPurchase()]);

    purchaseRepository = {
      createQueryBuilder: jest.fn().mockImplementation(buildQueryBuilder),
      create: jest.fn().mockImplementation((input: unknown) => input),
      save: jest
        .fn()
        .mockImplementation((input: Record<string, unknown>) =>
          Promise.resolve({ ...input, id: 12 }),
        ),
    };

    manager = {
      getRepository: jest.fn().mockReturnValue(purchaseRepository),
    };
    dataSource = {
      transaction: jest
        .fn()
        .mockImplementation(
          (callback: (entityManager: unknown) => Promise<unknown>) =>
            callback(manager),
        ),
    };
    spins = {
      prepareSpin: jest.fn().mockResolvedValue({
        spinner: { id: 7 },
        selectedAssignments: [],
        winningAssignment: {},
        isWinner: true,
        totalAmount: 30,
      }),
      persistSpin: jest.fn().mockResolvedValue({}),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PurchaseService,
        {
          provide: getRepositoryToken(UserPurchase),
          useValue: purchaseRepository,
        },
        { provide: DataSource, useValue: dataSource },
        { provide: SelectedSpinnerValueService, useValue: spins },
      ],
    }).compile();

    service = module.get<PurchaseService>(PurchaseService);
  });

  it('creates a pending INR purchase priced from the server-side assignments', async () => {
    const result = await service.create(5, {
      spinnerId: 7,
      selectedColorIds: [2, 4],
    });

    expect(spins.prepareSpin).toHaveBeenCalledWith(manager, 7, [2, 4]);
    expect(purchaseRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 5,
        spinnerId: 7,
        status: 'pending',
        totalAmount: 30,
        currency: 'INR',
        idempotencyKey: null,
      }),
    );
    expect(spins.persistSpin).toHaveBeenCalledWith(
      manager,
      5,
      expect.objectContaining({ totalAmount: 30 }),
      expect.objectContaining({ id: 12 }),
    );
    expect(result).toMatchObject({
      id: 12,
      reference: 'PUR-000012',
      status: 'pending',
      currency: 'INR',
      totalAmount: 30,
      isWinner: true,
      winningColorId: 4,
      winningPrizeAmount: 60,
    });
    expect(result.selections).toHaveLength(2);
    expect(result.selections[0]).toMatchObject({
      colorId: 2,
      amount: 10,
    });
    expect(result.selections[1]).toMatchObject({
      colorId: 4,
      amount: 20,
      isWinningResult: true,
    });
  });

  it('never marks a purchase as paid', async () => {
    await service.create(5, { spinnerId: 7, selectedColorIds: [4] });

    const [saved] = purchaseRepository.save.mock.calls[0] as [
      Record<string, unknown>,
    ];
    expect(saved.status).toBe('pending');
    expect(saved.paidAt).toBeUndefined();
    expect(saved.paymentReference).toBeUndefined();
  });

  it('rejects purchases whose selected colors have no payable amount', async () => {
    spins.prepareSpin.mockResolvedValueOnce({
      spinner: { id: 7 },
      selectedAssignments: [],
      winningAssignment: {},
      isWinner: false,
      totalAmount: 0,
    });

    await expect(
      service.create(5, { spinnerId: 7, selectedColorIds: [1] }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(purchaseRepository.save).not.toHaveBeenCalled();
    expect(spins.persistSpin).not.toHaveBeenCalled();
  });

  it('does not save a purchase when the spinner validation fails', async () => {
    spins.prepareSpin.mockRejectedValueOnce(
      new BadRequestException('Spinner is not active'),
    );

    await expect(
      service.create(5, { spinnerId: 7, selectedColorIds: [1] }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(purchaseRepository.save).not.toHaveBeenCalled();
  });

  it('rolls the purchase back when writing spin history fails', async () => {
    spins.persistSpin.mockRejectedValueOnce(new Error('history write failed'));

    await expect(
      service.create(5, { spinnerId: 7, selectedColorIds: [1] }),
    ).rejects.toThrow('history write failed');

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
  });

  it('returns the existing purchase for a repeated idempotency key', async () => {
    getOne.mockResolvedValue(buildPurchase());

    const first = await service.create(5, {
      spinnerId: 7,
      selectedColorIds: [2, 4],
      idempotencyKey: '11111111-1111-4111-8111-111111111111',
    });
    const second = await service.create(5, {
      spinnerId: 7,
      selectedColorIds: [2, 4],
      idempotencyKey: '11111111-1111-4111-8111-111111111111',
    });

    expect(first.id).toBe(second.id);
    expect(dataSource.transaction).not.toHaveBeenCalled();
    expect(spins.prepareSpin).not.toHaveBeenCalled();
    expect(spins.persistSpin).not.toHaveBeenCalled();
  });

  it('rejects an idempotency key already used by another user', async () => {
    getOne.mockResolvedValueOnce(buildPurchase({ userId: 99 }));

    await expect(
      service.create(5, {
        spinnerId: 7,
        selectedColorIds: [2, 4],
        idempotencyKey: '22222222-2222-4222-8222-222222222222',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('recovers a concurrent duplicate submission via the unique constraint', async () => {
    getOne.mockResolvedValueOnce(null).mockResolvedValueOnce(buildPurchase());
    dataSource.transaction.mockRejectedValueOnce({
      driverError: { code: '23505' },
    });

    const result = await service.create(5, {
      spinnerId: 7,
      selectedColorIds: [2, 4],
      idempotencyKey: '33333333-3333-4333-8333-333333333333',
    });

    expect(result.id).toBe(12);
    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
  });

  it('returns only the authenticated user purchases', async () => {
    const result = await service.findMine(5);

    expect(result).toHaveLength(1);
    expect(purchaseRepository.createQueryBuilder).toHaveBeenCalled();
    expect(getMany).toHaveBeenCalled();
  });

  it('enforces purchase ownership unless the caller is an admin', async () => {
    getOne.mockResolvedValue(buildPurchase());

    await expect(
      service.findOne(12, { userId: 5, role: 'user' }),
    ).resolves.toMatchObject({ id: 12 });

    await expect(
      service.findOne(12, { userId: 99, role: 'user' }),
    ).rejects.toBeInstanceOf(NotFoundException);

    getOne.mockResolvedValueOnce(buildPurchase({ userId: 99 }));
    await expect(
      service.findOne(12, { userId: 5, role: 'admin' }),
    ).resolves.toMatchObject({ id: 12 });
  });

  it('rejects an invalid purchase id before querying', async () => {
    await expect(
      service.findOne(0, { userId: 5, role: 'user' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(purchaseRepository.createQueryBuilder).not.toHaveBeenCalled();
  });
});
