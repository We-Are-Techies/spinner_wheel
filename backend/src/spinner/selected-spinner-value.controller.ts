import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Request,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { SelectedSpinnerValueService } from './selected-spinner-value.service';
import { BulkSpinRequestDto } from './dto/bulk-spin-request.dto';
import { SpinRequestDto } from './dto/spin-request.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';
import { requireUserId } from '../auth/require-user-id';

const spinValidationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

@Controller('selected-spinner-values')
export class SelectedSpinnerValueController {
  constructor(
    private readonly selectedSpinnerValueService: SelectedSpinnerValueService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Body(spinValidationPipe) spinRequest: SpinRequestDto,
    @Request() request: AuthenticatedRequest,
  ) {
    return this.selectedSpinnerValueService.create(
      requireUserId(request),
      spinRequest,
    );
  }

  @Post('bulk')
  @UseGuards(JwtAuthGuard)
  async createBulk(
    @Body(spinValidationPipe) bulkSpinRequest: BulkSpinRequestDto,
    @Request() request: AuthenticatedRequest,
  ) {
    return this.selectedSpinnerValueService.createMany(
      requireUserId(request),
      bulkSpinRequest.selections,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  async findAll() {
    return this.selectedSpinnerValueService.findAll();
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  async getStats() {
    return this.selectedSpinnerValueService.getStats();
  }

  @Get(':spinnerId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  async findBySpinner(@Param('spinnerId', ParseIntPipe) spinnerId: number) {
    return this.selectedSpinnerValueService.findBySpinner(spinnerId);
  }
}
