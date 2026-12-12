import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: {
    getAllAndOverride: jest.Mock;
  };
  let guard: RolesGuard;

  const contextWithRole = (role?: string): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => (role ? { user: { role } } : { user: {} }),
      }),
      getHandler: () => undefined,
      getClass: () => undefined,
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('allows requests to routes without role requirements', () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(contextWithRole())).toBe(true);
  });

  it('allows both admin and super_admin on admin routes', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin', 'super_admin']);

    expect(guard.canActivate(contextWithRole('admin'))).toBe(true);
    expect(guard.canActivate(contextWithRole('super_admin'))).toBe(true);
  });

  it('rejects regular users from admin routes', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin', 'super_admin']);

    expect(guard.canActivate(contextWithRole('user'))).toBe(false);
  });

  it('rejects requests without an authenticated user role', () => {
    reflector.getAllAndOverride.mockReturnValue(['admin', 'super_admin']);

    expect(guard.canActivate(contextWithRole())).toBe(false);
  });
});
