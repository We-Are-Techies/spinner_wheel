import { UnauthorizedException } from '@nestjs/common';
import type { AuthenticatedRequest } from './interfaces/authenticated-request.interface';

export function requireUserId(request: AuthenticatedRequest): number {
  if (!request.user) {
    throw new UnauthorizedException('Authentication required');
  }
  return request.user.userId;
}
