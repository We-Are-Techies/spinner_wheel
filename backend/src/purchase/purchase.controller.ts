import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Request,
  UnauthorizedException,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthenticatedRequest } from '../auth/interfaces/authenticated-request.interface';
import { requireUserId } from '../auth/require-user-id';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { PurchaseService } from './purchase.service';

const purchaseValidationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

@Controller('purchases')
export class PurchaseController {
  constructor(private readonly purchaseService: PurchaseService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Body(purchaseValidationPipe) createPurchaseDto: CreatePurchaseDto,
    @Request() request: AuthenticatedRequest,
  ) {
    return this.purchaseService.create(
      requireUserId(request),
      createPurchaseDto,
    );
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async findMine(@Request() request: AuthenticatedRequest) {
    return this.purchaseService.findMine(requireUserId(request));
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @Request() request: AuthenticatedRequest,
  ) {
    if (!request.user) {
      throw new UnauthorizedException('Authentication required');
    }
    return this.purchaseService.findOne(id, request.user);
  }
}
