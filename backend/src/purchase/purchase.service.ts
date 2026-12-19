import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { UserPurchase } from '../database/entities';
import { SelectedSpinnerValueService } from '../spinner/selected-spinner-value.service';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-request.interface';
import { CreatePurchaseDto } from './dto/create-purchase.dto';

interface SafeColor {
  id: number;
  colorName: string;
  colorSlug: string;
  hexCode: string | null;
}

export interface PurchaseSelectionResponse {
  id: number;
  colorId: number;
  colorName: string | null;
  colorSlug: string | null;
  colorHex: string | null;
  amount: number;
  isWinningResult: boolean;
}

export interface PurchaseSpinnerSummary {
  id: number;
  spinnerName: string;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  activeStatus: boolean;
}

export interface PurchaseResponse {
  id: number;
  reference: string;
  status: string;
  currency: string;
  totalAmount: number;
  paymentReference: string | null;
  paidAt: Date | null;
  createdAt: Date;
  spinner: PurchaseSpinnerSummary | null;
  winningColorId: number | null;
  winningColor: SafeColor | null;
  winningPrizeAmount: number | null;
  isWinner: boolean;
  selections: PurchaseSelectionResponse[];
}

const ADMIN_ROLES = ['admin', 'super_admin'];

@Injectable()
export class PurchaseService {
  constructor(
    @InjectRepository(UserPurchase)
    private readonly purchases: Repository<UserPurchase>,
    private readonly dataSource: DataSource,
    private readonly spins: SelectedSpinnerValueService,
  ) {}

  async create(
    userId: number,
    dto: CreatePurchaseDto,
  ): Promise<PurchaseResponse> {
    const idempotencyKey = dto.idempotencyKey ?? null;

    if (idempotencyKey) {
      const existing = await this.findByIdempotencyKey(idempotencyKey);
      if (existing) {
        return this.replay(existing, userId);
      }
    }

    try {
      return await this.dataSource.transaction(async (manager) => {
        const prepared = await this.spins.prepareSpin(
          manager,
          dto.spinnerId,
          dto.selectedColorIds,
        );
        if (prepared.totalAmount <= 0) {
          throw new BadRequestException(
            'Selected colors do not have a payable amount',
          );
        }

        const repository = manager.getRepository(UserPurchase);
        const purchase = await repository.save(
          repository.create({
            userId,
            spinnerId: prepared.spinner.id,
            status: 'pending',
            totalAmount: prepared.totalAmount,
            currency: 'INR',
            idempotencyKey,
          }),
        );

        await this.spins.persistSpin(manager, userId, prepared, purchase);

        return this.toResponse(
          await this.findPurchaseById(manager, purchase.id),
        );
      });
    } catch (error) {
      if (idempotencyKey && this.isUniqueViolation(error)) {
        const existing = await this.findByIdempotencyKey(idempotencyKey);
        if (existing) {
          return this.replay(existing, userId);
        }
      }
      throw error;
    }
  }

  async findMine(userId: number): Promise<PurchaseResponse[]> {
    const purchases = await this.detailsQuery(this.purchases)
      .where('purchase.userId = :userId', { userId })
      .andWhere('purchase.deletedAt IS NULL')
      .orderBy('purchase.createdAt', 'DESC')
      .addOrderBy('value.id', 'ASC')
      .getMany();

    return purchases.map((purchase) => this.toResponse(purchase));
  }

  async findOne(
    id: number,
    user: AuthenticatedUser,
  ): Promise<PurchaseResponse> {
    if (!Number.isInteger(id) || id < 1) {
      throw new BadRequestException('Purchase id must be a positive integer');
    }

    const purchase = await this.detailsQuery(this.purchases)
      .where('purchase.id = :id', { id })
      .andWhere('purchase.deletedAt IS NULL')
      .orderBy('value.id', 'ASC')
      .getOne();

    const isAdmin = ADMIN_ROLES.includes(user.role);
    if (!purchase || (!isAdmin && purchase.userId !== user.userId)) {
      throw new NotFoundException('Purchase not found');
    }

    return this.toResponse(purchase);
  }

  private replay(existing: UserPurchase, userId: number): PurchaseResponse {
    if (existing.userId !== userId) {
      throw new ConflictException('Idempotency key has already been used');
    }
    return this.toResponse(existing);
  }

  private findByIdempotencyKey(
    idempotencyKey: string,
  ): Promise<UserPurchase | null> {
    return this.detailsQuery(this.purchases)
      .where('purchase.idempotencyKey = :idempotencyKey', { idempotencyKey })
      .orderBy('value.id', 'ASC')
      .getOne();
  }

  private findPurchaseById(
    manager: EntityManager,
    id: number,
  ): Promise<UserPurchase> {
    return this.detailsQuery(manager.getRepository(UserPurchase))
      .where('purchase.id = :id', { id })
      .andWhere('purchase.deletedAt IS NULL')
      .orderBy('value.id', 'ASC')
      .getOneOrFail();
  }

  private detailsQuery(repository: Repository<UserPurchase>) {
    return repository
      .createQueryBuilder('purchase')
      .leftJoinAndSelect('purchase.spinner', 'spinner')
      .leftJoinAndSelect('purchase.values', 'value')
      .leftJoinAndSelect('value.color', 'color')
      .leftJoinAndSelect('value.winningColor', 'winningColor');
  }

  private toResponse(purchase: UserPurchase): PurchaseResponse {
    const values = purchase.values ?? [];
    const winningValue = values.find(
      (value) =>
        value.winningColorId !== null && value.winningColorId !== undefined,
    );
    const winningColorEntity =
      values.find((value) => value.winningColor)?.winningColor ?? null;
    const winningColor: SafeColor | null = winningColorEntity
      ? {
          id: winningColorEntity.id,
          colorName: winningColorEntity.colorName,
          colorSlug: winningColorEntity.colorSlug,
          hexCode: winningColorEntity.hexCode ?? null,
        }
      : null;
    const winningPrizeAmount =
      values[0]?.winningPrizeAmount !== null &&
      values[0]?.winningPrizeAmount !== undefined
        ? Number(values[0].winningPrizeAmount)
        : null;

    return {
      id: purchase.id,
      reference: `PUR-${String(purchase.id).padStart(6, '0')}`,
      status: purchase.status,
      currency: purchase.currency,
      totalAmount: Number(purchase.totalAmount),
      paymentReference: purchase.paymentReference ?? null,
      paidAt: purchase.paidAt ?? null,
      createdAt: purchase.createdAt,
      spinner: purchase.spinner
        ? {
            id: purchase.spinner.id,
            spinnerName: purchase.spinner.spinnerName,
            startDate: purchase.spinner.startDate ?? null,
            endDate: purchase.spinner.endDate ?? null,
            startTime: purchase.spinner.startTime ?? null,
            endTime: purchase.spinner.endTime ?? null,
            activeStatus: purchase.spinner.activeStatus,
          }
        : null,
      winningColorId: winningValue?.winningColorId ?? null,
      winningColor,
      winningPrizeAmount,
      isWinner: values.some((value) => value.isWinningResult),
      selections: values.map((value) => ({
        id: value.id,
        colorId: value.selectedColor,
        colorName: value.color?.colorName ?? null,
        colorSlug: value.color?.colorSlug ?? null,
        colorHex: value.color?.hexCode ?? null,
        amount: Number(value.amount),
        isWinningResult: value.isWinningResult,
      })),
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    const typed = error as
      | { code?: string; driverError?: { code?: string } }
      | null
      | undefined;
    return (typed?.driverError?.code ?? typed?.code) === '23505';
  }
}
