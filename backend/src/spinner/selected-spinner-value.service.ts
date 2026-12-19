import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { DataSource, EntityManager, Repository } from 'typeorm';
import {
  SelectedSpinnerValue,
  Spinner,
  SpinnerColor,
  SpinnerColorAssignment,
  UserPurchase,
} from '../database/entities';
import {
  SPINNER_COLOR_COUNT,
  toMinorUnits,
} from './dto/spinner-assignment.validator';
import { SpinRequestDto } from './dto/spin-request.dto';
import {
  getKolkataNowParts,
  hasSpinnerStarted,
  isSpinnerExpired,
} from './spinner-schedule';
import { calculateWinningPrize } from './winning-prize';

interface SafeColor {
  id: number;
  colorName: string;
  colorSlug: string;
  hexCode: string | null;
}

interface SpinSelectionResult {
  id: number;
  colorId: number;
  position: number;
  amount: number;
  isWinningResult: boolean;
  color: SafeColor | null;
}

export interface SpinResult {
  spinGroupId: string;
  spinnerId: number;
  winningColorId: number;
  winningColor: SafeColor | null;
  /** 3× the winning colour's purchase amount. */
  winningAmount: number;
  isWinner: boolean;
  selections: SpinSelectionResult[];
}

/**
 * A validated spin that has not been written to history yet. It is shared by
 * the legacy spin endpoints and the purchase flow so both use exactly the
 * same availability, assignment and winner rules.
 */
export interface PreparedSpin {
  spinner: Spinner;
  selectedAssignments: SpinnerColorAssignment[];
  winningAssignment: SpinnerColorAssignment;
  isWinner: boolean;
  totalAmount: number;
}

interface RawStatRow {
  spinnerId: string;
  selectedColor: string;
  count: string;
}

@Injectable()
export class SelectedSpinnerValueService {
  constructor(
    @InjectRepository(SelectedSpinnerValue)
    private readonly values: Repository<SelectedSpinnerValue>,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    userId: number,
    spinRequest: SpinRequestDto,
  ): Promise<SpinResult> {
    const { results } = await this.createMany(userId, [spinRequest]);
    return results[0];
  }

  async createMany(
    userId: number,
    selections: SpinRequestDto[],
  ): Promise<{ results: SpinResult[]; count: number }> {
    if (selections.length === 0) {
      throw new BadRequestException('At least one spin is required');
    }

    return this.dataSource.transaction(async (manager) => {
      const results: SpinResult[] = [];

      for (const selection of selections) {
        const prepared = await this.prepareSpin(
          manager,
          selection.spinnerId,
          selection.selectedColorIds,
        );
        results.push(await this.persistSpin(manager, userId, prepared));
      }

      return { results, count: results.length };
    });
  }

  /**
   * Validates a spin request against the spinner configuration without
   * writing anything. Must run inside the caller's transaction.
   */
  async prepareSpin(
    manager: EntityManager,
    spinnerId: number,
    selectedColorIdsInput: number[],
  ): Promise<PreparedSpin> {
    if (!Number.isInteger(spinnerId) || spinnerId < 1) {
      throw new BadRequestException('spinnerId must be a positive integer');
    }

    const spinner = await manager
      .getRepository(Spinner)
      .createQueryBuilder('spinner')
      .leftJoinAndSelect('spinner.colorAssignments', 'assignment')
      .leftJoinAndSelect('assignment.color', 'color')
      .where('spinner.id = :spinnerId', { spinnerId })
      .andWhere('spinner.deletedAt IS NULL')
      .orderBy('assignment.position', 'ASC')
      .getOne();

    if (!spinner) {
      throw new NotFoundException('Spinner not found');
    }

    await this.assertSpinnerIsAvailable(spinner);

    const assignments = [...(spinner.colorAssignments ?? [])].sort(
      (first, second) => first.position - second.position,
    );
    if (assignments.length !== SPINNER_COLOR_COUNT) {
      throw new BadRequestException('Spinner is not configured for spins');
    }

    const winningAssignments = assignments.filter(
      (assignment) => assignment.isWinningColor,
    );
    if (winningAssignments.length !== 1) {
      throw new InternalServerErrorException(
        'Spinner configuration is invalid',
      );
    }
    const winningAssignment = winningAssignments[0];

    const selectedColorIds = [...selectedColorIdsInput];
    if (
      selectedColorIds.length < 1 ||
      selectedColorIds.length > SPINNER_COLOR_COUNT
    ) {
      throw new BadRequestException(
        `Select between 1 and ${SPINNER_COLOR_COUNT} colors`,
      );
    }
    if (new Set(selectedColorIds).size !== selectedColorIds.length) {
      throw new BadRequestException(
        'Selected colors must not contain duplicates',
      );
    }

    const assignmentByColorId = new Map(
      assignments.map((assignment) => [assignment.colorId, assignment]),
    );
    const selectedAssignments: SpinnerColorAssignment[] = [];
    for (const colorId of selectedColorIds) {
      const assignment = assignmentByColorId.get(colorId);
      if (!assignment) {
        throw new BadRequestException(
          'Selected color is not available for this spinner',
        );
      }
      selectedAssignments.push(assignment);
    }
    selectedAssignments.sort(
      (first, second) => first.position - second.position,
    );

    const totalMinorUnits = selectedAssignments.reduce(
      (sum, assignment) => sum + toMinorUnits(Number(assignment.amount)),
      0,
    );

    return {
      spinner,
      selectedAssignments,
      winningAssignment,
      isWinner: selectedAssignments.some(
        (assignment) => assignment.colorId === winningAssignment.colorId,
      ),
      totalAmount: totalMinorUnits / 100,
    };
  }

  /**
   * Writes the prepared spin to history, optionally linked to a purchase.
   * Must run inside the caller's transaction.
   */
  async persistSpin(
    manager: EntityManager,
    userId: number,
    prepared: PreparedSpin,
    purchase?: UserPurchase | null,
  ): Promise<SpinResult> {
    const { spinner, selectedAssignments, winningAssignment, isWinner } =
      prepared;
    const spinGroupId = randomUUID();
    const winningColorId = winningAssignment.colorId;
    const winningPrizeAmount = calculateWinningPrize(
      Number(winningAssignment.amount),
    );

    const historyRepository = manager.getRepository(SelectedSpinnerValue);
    const historyEntries = selectedAssignments.map((assignment) =>
      historyRepository.create({
        userId,
        spinnerId: spinner.id,
        selectedColor: assignment.colorId,
        amount: Number(assignment.amount).toFixed(2),
        spinGroupId,
        winningColorId,
        isWinningResult: isWinner && assignment.colorId === winningColorId,
        purchaseId: purchase?.id ?? null,
        winningPrizeAmount,
      }),
    );
    const savedEntries = await historyRepository.save(historyEntries);

    const selections = savedEntries.map((entry, index) => {
      const assignment = selectedAssignments[index];
      return {
        id: entry.id,
        colorId: assignment.colorId,
        position: assignment.position,
        amount: Number(assignment.amount),
        isWinningResult: entry.isWinningResult,
        color: this.toSafeColor(assignment.color),
      };
    });

    return {
      spinGroupId,
      spinnerId: spinner.id,
      winningColorId,
      winningColor: this.toSafeColor(winningAssignment.color),
      winningAmount: winningPrizeAmount,
      isWinner,
      selections,
    };
  }

  async findBySpinner(spinnerId: number) {
    if (!Number.isInteger(spinnerId) || spinnerId < 1) {
      throw new BadRequestException('Spinner id must be a positive integer');
    }

    return this.values
      .createQueryBuilder('value')
      .leftJoinAndSelect('value.color', 'color')
      .leftJoinAndSelect('value.winningColor', 'winningColor')
      .leftJoin('value.user', 'user')
      .addSelect(['user.id', 'user.email'])
      .leftJoin('value.spinner', 'spinner')
      .addSelect(['spinner.id', 'spinner.spinnerName'])
      .where('value.spinnerId = :spinnerId', { spinnerId })
      .andWhere('value.deletedAt IS NULL')
      .orderBy('value.createdAt', 'DESC')
      .getMany();
  }

  async findAll() {
    return this.values
      .createQueryBuilder('value')
      .leftJoinAndSelect('value.color', 'color')
      .leftJoinAndSelect('value.winningColor', 'winningColor')
      .leftJoin('value.user', 'user')
      .addSelect(['user.id', 'user.email'])
      .leftJoin('value.spinner', 'spinner')
      .addSelect(['spinner.id', 'spinner.spinnerName'])
      .where('value.deletedAt IS NULL')
      .orderBy('value.createdAt', 'DESC')
      .getMany();
  }

  async getStats() {
    const rows = await this.values
      .createQueryBuilder('value')
      .select('value.spinnerId', 'spinnerId')
      .addSelect('value.selectedColor', 'selectedColor')
      .addSelect('COUNT(*)', 'count')
      .where('value.deletedAt IS NULL')
      .groupBy('value.spinnerId')
      .addGroupBy('value.selectedColor')
      .getRawMany<RawStatRow>();

    return rows.map((row) => ({
      spinnerId: Number(row.spinnerId),
      selectedColor: Number(row.selectedColor),
      _count: { _all: Number(row.count) },
    }));
  }

  private async assertSpinnerIsAvailable(spinner: Spinner): Promise<void> {
    if (!spinner.activeStatus) {
      throw new BadRequestException('Spinner is not active');
    }

    const nowParts = getKolkataNowParts();

    if (isSpinnerExpired(spinner, nowParts)) {
      // Persist the deactivation outside the spin transaction: this check
      // runs before any history is written, and throwing inside the
      // transaction would roll back an update made through its manager.
      await this.dataSource
        .getRepository(Spinner)
        .update(spinner.id, { activeStatus: false });
      throw new BadRequestException('Spinner is no longer available');
    }

    if (!hasSpinnerStarted(spinner, nowParts)) {
      throw new BadRequestException('Spinner is not available yet');
    }
  }

  private toSafeColor(color?: SpinnerColor): SafeColor | null {
    if (!color) {
      return null;
    }
    return {
      id: color.id,
      colorName: color.colorName,
      colorSlug: color.colorSlug,
      hexCode: color.hexCode ?? null,
    };
  }
}
