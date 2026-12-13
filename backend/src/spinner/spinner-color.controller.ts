import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SpinnerColor } from '../database/entities';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('spinner-colors')
@UseGuards(JwtAuthGuard)
export class SpinnerColorController {
  constructor(
    @InjectRepository(SpinnerColor)
    private readonly colors: Repository<SpinnerColor>,
  ) {}

  @Get()
  async findAll() {
    return this.colors.find();
  }
}
