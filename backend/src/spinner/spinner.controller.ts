import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Request,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { SpinnerService } from './spinner.service';
import { CreateSpinnerDto } from './dto/create-spinner.dto';
import { UpdateSpinnerDto } from './dto/update-spinner.dto';
import { UpdateSpinnerStatusDto } from './dto/update-spinner-status.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';
import { requireUserId } from '../auth/require-user-id';

const spinnerValidationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

@Controller('spinners')
export class SpinnerController {
  constructor(private readonly spinnerService: SpinnerService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  async create(
    @Body(spinnerValidationPipe) createSpinnerDto: CreateSpinnerDto,
    @Request() request: AuthenticatedRequest,
  ) {
    return this.spinnerService.create(createSpinnerDto, requireUserId(request));
  }

  @Get('admin')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  async findAllForAdmin() {
    return this.spinnerService.findAllForAdmin();
  }

  @Get()
  async findAll() {
    return this.spinnerService.findAllAvailable();
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body(spinnerValidationPipe) updateStatusDto: UpdateSpinnerStatusDto,
  ) {
    return this.spinnerService.updateStatus(id, updateStatusDto.activeStatus);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body(spinnerValidationPipe) updateSpinnerDto: UpdateSpinnerDto,
  ) {
    return this.spinnerService.update(id, updateSpinnerDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'super_admin')
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @Request() request: AuthenticatedRequest,
  ) {
    return this.spinnerService.softDelete(id, requireUserId(request));
  }
}
