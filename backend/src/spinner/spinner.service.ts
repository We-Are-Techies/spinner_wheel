import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, IsNull, Repository } from 'typeorm';
import {
  Spinner,
  SpinnerColor,
  SpinnerColorAssignment,
} from '../database/entities';
import { CreateSpinnerDto } from './dto/create-spinner.dto';
import { UpdateSpinnerDto } from './dto/update-spinner.dto';
import { SpinnerColorAssignmentDto } from './dto/spinner-color-assignment.dto';
import {
  validateSpinnerAssignmentSet,
  validateSpinnerSchedule,
} from './dto/spinner-assignment.validator';
import {
  getKolkataNowParts,
  isSpinnerExpired,
  normalizeStoredTime,
} from './spinner-schedule';

interface SafeColor {
  id: number;
  colorName: string;
  colorSlug: string;
  hexCode: string | null;
}

interface PublicColorAssignment {
  id: number;
  colorId: number;
  amount: number;
  position: number;
  color: SafeColor | null;
}

interface AdminColorAssignment extends PublicColorAssignment {
  isWinningColor: boolean;
}

export interface PublicSpinner {
  id: number;
  spinnerName: string;
  totalAmount: number | null;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  activeStatus: boolean;
  createdAt: Date;
  updatedAt: Date;
  colorAssignments: PublicColorAssignment[];
}

export interface AdminSpinner extends PublicSpinner {
  userId: number | null;
  colorAssignments: AdminColorAssignment[];
}

@Injectable()
export class SpinnerService {
  constructor(
    @InjectRepository(Spinner) private readonly spinners: Repository<Spinner>,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    createSpinnerDto: CreateSpinnerDto,
    creatorId: number,
  ): Promise<AdminSpinner> {
    const spinnerName = this.requireName(createSpinnerDto.spinnerName);
    this.assertValidSchedule(
      createSpinnerDto.startDate,
      createSpinnerDto.endDate,
      createSpinnerDto.startTime,
      createSpinnerDto.endTime,
    );
    if (
      (createSpinnerDto.activeStatus ?? true) &&
      isSpinnerExpired(createSpinnerDto, getKolkataNowParts())
    ) {
      throw new BadRequestException(
        'Cannot create an expired spinner with active status enabled. Update its end date/time first.',
      );
    }
    this.assertValidAssignments(
      createSpinnerDto.colorAssignments,
      createSpinnerDto.totalAmount,
    );

    return this.dataSource.transaction(async (manager) => {
      await this.assertColorsExist(manager, createSpinnerDto.colorAssignments);

      const spinnerRepository = manager.getRepository(Spinner);
      const spinner = spinnerRepository.create({
        spinnerName,
        totalAmount: createSpinnerDto.totalAmount,
        startDate: createSpinnerDto.startDate,
        endDate: createSpinnerDto.endDate,
        startTime: this.toDatabaseTime(createSpinnerDto.startTime),
        endTime: this.toDatabaseTime(createSpinnerDto.endTime),
        userId: creatorId,
        activeStatus: createSpinnerDto.activeStatus ?? true,
      });
      const savedSpinner = await spinnerRepository.save(spinner);

      const assignmentRepository = manager.getRepository(
        SpinnerColorAssignment,
      );
      await assignmentRepository.save(
        createSpinnerDto.colorAssignments.map((assignment) =>
          assignmentRepository.create({
            spinnerId: savedSpinner.id,
            colorId: assignment.colorId,
            amount: assignment.amount,
            position: assignment.position,
            isWinningColor: assignment.isWinningColor,
          }),
        ),
      );

      return this.toAdminSpinner(
        await this.findSpinnerForAdmin(manager, savedSpinner.id),
      );
    });
  }

  async deactivateExpiredSpinners(now: Date = new Date()): Promise<number> {
    const { date: today, time: nowTime } = getKolkataNowParts(now);

    const result = await this.spinners
      .createQueryBuilder()
      .update(Spinner)
      .set({ activeStatus: false })
      .where('active_status = :activeStatus', { activeStatus: true })
      .andWhere('deleted_at IS NULL')
      .andWhere(
        '(end_date < :today OR (end_date = :today AND end_time IS NOT NULL AND end_time <= :nowTime))',
        { today, nowTime },
      )
      .execute();

    return result.affected ?? 0;
  }

  async findAllForAdmin(): Promise<AdminSpinner[]> {
    await this.deactivateExpiredSpinners();

    const spinners = await this.spinnerQuery(this.spinners)
      .where('spinner.deletedAt IS NULL')
      .orderBy('spinner.createdAt', 'DESC')
      .addOrderBy('assignment.position', 'ASC')
      .getMany();

    return spinners.map((spinner) => this.toAdminSpinner(spinner));
  }

  async findAllAvailable(): Promise<PublicSpinner[]> {
    await this.deactivateExpiredSpinners();

    const { date: today, time: nowTime } = getKolkataNowParts();
    const spinners = await this.spinnerQuery(this.spinners)
      .where('spinner.deletedAt IS NULL')
      .andWhere('spinner.activeStatus = :activeStatus', {
        activeStatus: true,
      })
      .andWhere(
        '(spinner.startDate IS NULL OR spinner.startDate < :today OR (spinner.startDate = :today AND (spinner.startTime IS NULL OR spinner.startTime <= :nowTime)))',
        { today, nowTime },
      )
      .andWhere(
        '(spinner.endDate IS NULL OR spinner.endDate > :todayEnd OR (spinner.endDate = :todayEnd AND (spinner.endTime IS NULL OR spinner.endTime > :nowTimeEnd)))',
        { todayEnd: today, nowTimeEnd: nowTime },
      )
      .orderBy('spinner.createdAt', 'DESC')
      .addOrderBy('assignment.position', 'ASC')
      .getMany();

    return spinners.map((spinner) => this.toPublicSpinner(spinner));
  }

  async update(
    id: number,
    updateSpinnerDto: UpdateSpinnerDto,
  ): Promise<AdminSpinner> {
    this.assertSpinnerId(id);

    return this.dataSource.transaction(async (manager) => {
      const currentSpinner = await this.findSpinnerForAdmin(manager, id);

      const spinnerName =
        updateSpinnerDto.spinnerName !== undefined
          ? this.requireName(updateSpinnerDto.spinnerName)
          : currentSpinner.spinnerName;
      const startDate =
        updateSpinnerDto.startDate !== undefined
          ? updateSpinnerDto.startDate
          : (currentSpinner.startDate ?? null);
      const endDate =
        updateSpinnerDto.endDate !== undefined
          ? updateSpinnerDto.endDate
          : (currentSpinner.endDate ?? null);
      const startTime =
        updateSpinnerDto.startTime !== undefined
          ? updateSpinnerDto.startTime
          : this.normalizeTime(currentSpinner.startTime);
      const endTime =
        updateSpinnerDto.endTime !== undefined
          ? updateSpinnerDto.endTime
          : this.normalizeTime(currentSpinner.endTime);
      this.assertValidSchedule(startDate, endDate, startTime, endTime);

      const resultingActiveStatus =
        updateSpinnerDto.activeStatus ?? currentSpinner.activeStatus;
      if (
        resultingActiveStatus &&
        isSpinnerExpired(
          { startDate, endDate, startTime, endTime },
          getKolkataNowParts(),
        )
      ) {
        throw new BadRequestException(
          'Cannot activate an expired spinner. Update its end date/time first.',
        );
      }

      let targetTotalAmount = currentSpinner.totalAmount ?? null;
      if (updateSpinnerDto.totalAmount !== undefined) {
        targetTotalAmount = updateSpinnerDto.totalAmount;
      }

      if (updateSpinnerDto.colorAssignments !== undefined) {
        if (targetTotalAmount === null) {
          throw new BadRequestException(
            'totalAmount is required when updating color assignments',
          );
        }
        this.assertValidAssignments(
          updateSpinnerDto.colorAssignments,
          targetTotalAmount,
        );
        await this.assertColorsExist(
          manager,
          updateSpinnerDto.colorAssignments,
        );
      } else if (updateSpinnerDto.totalAmount !== undefined) {
        this.assertValidAssignments(
          currentSpinner.colorAssignments,
          updateSpinnerDto.totalAmount,
        );
      }

      const updates: Partial<Spinner> = {};
      if (spinnerName !== currentSpinner.spinnerName) {
        updates.spinnerName = spinnerName;
      }
      if (targetTotalAmount !== (currentSpinner.totalAmount ?? null)) {
        updates.totalAmount = targetTotalAmount;
      }
      if (startDate !== (currentSpinner.startDate ?? null)) {
        updates.startDate = startDate;
      }
      if (endDate !== (currentSpinner.endDate ?? null)) {
        updates.endDate = endDate;
      }
      const normalizedStartTime = this.normalizeTime(startTime);
      const normalizedEndTime = this.normalizeTime(endTime);
      if (
        normalizedStartTime !== this.normalizeTime(currentSpinner.startTime)
      ) {
        updates.startTime = this.toDatabaseTime(normalizedStartTime);
      }
      if (normalizedEndTime !== this.normalizeTime(currentSpinner.endTime)) {
        updates.endTime = this.toDatabaseTime(normalizedEndTime);
      }
      if (
        updateSpinnerDto.activeStatus !== undefined &&
        updateSpinnerDto.activeStatus !== currentSpinner.activeStatus
      ) {
        updates.activeStatus = updateSpinnerDto.activeStatus;
      }

      const spinnerRepository = manager.getRepository(Spinner);
      if (Object.keys(updates).length > 0) {
        await spinnerRepository.update(id, updates);
      }

      if (updateSpinnerDto.colorAssignments !== undefined) {
        const assignmentRepository = manager.getRepository(
          SpinnerColorAssignment,
        );
        await assignmentRepository.delete({ spinnerId: id });
        await assignmentRepository.save(
          updateSpinnerDto.colorAssignments.map((assignment) =>
            assignmentRepository.create({
              spinnerId: id,
              colorId: assignment.colorId,
              amount: assignment.amount,
              position: assignment.position,
              isWinningColor: assignment.isWinningColor,
            }),
          ),
        );
      }

      return this.toAdminSpinner(await this.findSpinnerForAdmin(manager, id));
    });
  }

  async updateStatus(id: number, activeStatus: boolean): Promise<AdminSpinner> {
    this.assertSpinnerId(id);

    const spinner = await this.spinners.findOne({
      where: { id, deletedAt: IsNull() },
    });
    if (!spinner) {
      throw new NotFoundException('Spinner not found');
    }

    if (activeStatus && isSpinnerExpired(spinner, getKolkataNowParts())) {
      throw new BadRequestException(
        'Cannot activate an expired spinner. Update its end date/time first.',
      );
    }

    if (spinner.activeStatus !== activeStatus) {
      await this.spinners.update(id, { activeStatus });
    }

    return this.toAdminSpinner(await this.findAdminById(id));
  }

  async softDelete(
    id: number,
    deletedById: number,
  ): Promise<{ id: number; deletedAt: Date; deletedById: number }> {
    this.assertSpinnerId(id);

    return this.dataSource.transaction(async (manager) => {
      const spinnerRepository = manager.getRepository(Spinner);
      const spinner = await spinnerRepository.findOne({
        where: { id, deletedAt: IsNull() },
      });
      if (!spinner) {
        throw new NotFoundException('Spinner not found');
      }

      const deletedAt = new Date();
      await spinnerRepository.update(id, {
        deletedAt,
        deletedById,
        activeStatus: false,
      });

      return { id, deletedAt, deletedById };
    });
  }

  private spinnerQuery(repository: Repository<Spinner>) {
    return repository
      .createQueryBuilder('spinner')
      .leftJoinAndSelect('spinner.colorAssignments', 'assignment')
      .leftJoinAndSelect('assignment.color', 'color');
  }

  private async findSpinnerForAdmin(
    manager: EntityManager,
    id: number,
  ): Promise<Spinner> {
    const spinner = await this.spinnerQuery(manager.getRepository(Spinner))
      .where('spinner.id = :id', { id })
      .andWhere('spinner.deletedAt IS NULL')
      .orderBy('assignment.position', 'ASC')
      .getOne();

    if (!spinner) {
      throw new NotFoundException('Spinner not found');
    }
    return spinner;
  }

  private async findAdminById(id: number): Promise<Spinner> {
    const spinner = await this.spinnerQuery(this.spinners)
      .where('spinner.id = :id', { id })
      .andWhere('spinner.deletedAt IS NULL')
      .orderBy('assignment.position', 'ASC')
      .getOne();

    if (!spinner) {
      throw new NotFoundException('Spinner not found');
    }
    return spinner;
  }

  private requireName(value: string): string {
    const spinnerName = value.trim();
    if (!spinnerName) {
      throw new BadRequestException('spinnerName must not be empty');
    }
    return spinnerName;
  }

  private assertSpinnerId(id: number): void {
    if (!Number.isInteger(id) || id < 1) {
      throw new BadRequestException('Spinner id must be a positive integer');
    }
  }

  private assertValidSchedule(
    startDate?: unknown,
    endDate?: unknown,
    startTime?: unknown,
    endTime?: unknown,
  ): void {
    const errors = validateSpinnerSchedule(
      startDate,
      endDate,
      startTime,
      endTime,
    );
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
  }

  private normalizeTime(value?: string | null): string | null {
    if (!value) {
      return null;
    }
    return normalizeStoredTime(value) ?? value.slice(0, 8);
  }

  private toDatabaseTime(value?: string | null): string | null {
    if (!value) {
      return null;
    }
    const normalized = value.slice(0, 8);
    return normalized.length === 5 ? `${normalized}:00` : normalized;
  }

  private assertValidAssignments(
    assignments: unknown,
    totalAmount: unknown,
  ): void {
    const errors = validateSpinnerAssignmentSet(assignments, totalAmount);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
  }

  private async assertColorsExist(
    manager: EntityManager,
    assignments: SpinnerColorAssignmentDto[],
  ): Promise<void> {
    const colorIds = assignments.map((assignment) => assignment.colorId);
    const colors = await manager.getRepository(SpinnerColor).findBy({
      id: In(colorIds),
    });

    if (colors.length !== colorIds.length) {
      throw new BadRequestException('One or more selected colors do not exist');
    }
  }

  private sortedAssignments(
    assignments?: SpinnerColorAssignment[],
  ): SpinnerColorAssignment[] {
    return [...(assignments ?? [])].sort(
      (first, second) => first.position - second.position,
    );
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

  private toPublicSpinner(spinner: Spinner): PublicSpinner {
    return {
      id: spinner.id,
      spinnerName: spinner.spinnerName,
      totalAmount: spinner.totalAmount ?? null,
      startDate: spinner.startDate ?? null,
      endDate: spinner.endDate ?? null,
      startTime: this.normalizeTime(spinner.startTime),
      endTime: this.normalizeTime(spinner.endTime),
      activeStatus: spinner.activeStatus,
      createdAt: spinner.createdAt,
      updatedAt: spinner.updatedAt,
      colorAssignments: this.sortedAssignments(spinner.colorAssignments).map(
        (assignment) => ({
          id: assignment.id,
          colorId: assignment.colorId,
          amount: assignment.amount,
          position: assignment.position,
          color: this.toSafeColor(assignment.color),
        }),
      ),
    };
  }

  private toAdminSpinner(spinner: Spinner): AdminSpinner {
    return {
      ...this.toPublicSpinner(spinner),
      userId: spinner.userId ?? null,
      colorAssignments: this.sortedAssignments(spinner.colorAssignments).map(
        (assignment) => ({
          id: assignment.id,
          colorId: assignment.colorId,
          amount: assignment.amount,
          position: assignment.position,
          isWinningColor: assignment.isWinningColor,
          color: this.toSafeColor(assignment.color),
        }),
      ),
    };
  }
}
