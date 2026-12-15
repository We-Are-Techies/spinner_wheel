import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';
import { RoleService } from '../role/role.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
  compare: jest.fn(),
}));

describe('AuthService', () => {
  let service: AuthService;
  let userService: {
    findByEmail: jest.Mock;
    findById: jest.Mock;
    create: jest.Mock;
  };
  let roleService: {
    findBySlug: jest.Mock;
  };
  let jwtService: {
    sign: jest.Mock;
  };

  const userRole = { id: 3, roleName: 'User', slug: 'user' };
  const createdUser = {
    id: 10,
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'hashed-password',
    phoneNumber: null,
    roleId: userRole.id,
    role: userRole,
  };

  beforeEach(async () => {
    userService = {
      findByEmail: jest.fn().mockResolvedValue(null),
      findById: jest.fn().mockResolvedValue(createdUser),
      create: jest.fn().mockResolvedValue(createdUser),
    };
    roleService = {
      findBySlug: jest.fn().mockResolvedValue(userRole),
    };
    jwtService = {
      sign: jest.fn().mockReturnValue('signed-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: userService },
        { provide: RoleService, useValue: roleService },
        { provide: JwtService, useValue: jwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('assigns the user role to public registrations', async () => {
      const result = await service.register({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'password123',
      });

      expect(roleService.findBySlug).toHaveBeenCalledWith('user');
      expect(userService.create).toHaveBeenCalledWith(
        expect.objectContaining({ roleId: userRole.id }),
      );
      expect(result.user.role.slug).toBe('user');
    });

    it('ignores client-supplied role fields and never assigns admin roles', async () => {
      const payloadWithRole = {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'password123',
        role: 'super_admin',
        roleId: 2,
        slug: 'admin',
      } as unknown as Parameters<AuthService['register']>[0];

      const result = await service.register(payloadWithRole);

      expect(roleService.findBySlug).toHaveBeenCalledTimes(1);
      expect(roleService.findBySlug).toHaveBeenCalledWith('user');
      expect(roleService.findBySlug).not.toHaveBeenCalledWith('admin');
      expect(roleService.findBySlug).not.toHaveBeenCalledWith('super_admin');
      expect(result.user.role.slug).toBe('user');
    });

    it('hashes the password and signs a token containing the user role', async () => {
      await service.register({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'password123',
      });

      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
      expect(userService.create).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hashed-password' }),
      );
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: createdUser.id,
        email: createdUser.email,
        role: userRole.slug,
      });
    });

    it('rejects a duplicate email', async () => {
      userService.findByEmail.mockResolvedValueOnce(createdUser);

      await expect(
        service.register({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'password123',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(userService.create).not.toHaveBeenCalled();
    });

    it('fails registration when the user role is not seeded', async () => {
      roleService.findBySlug.mockResolvedValueOnce(null);

      await expect(
        service.register({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'password123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(userService.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns an access token and a safe user payload for valid credentials', async () => {
      userService.findByEmail.mockResolvedValueOnce(createdUser);
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(true);

      const result = await service.login({
        email: 'jane@example.com',
        password: 'password123',
      });

      expect(bcrypt.compare).toHaveBeenCalledWith(
        'password123',
        'hashed-password',
      );
      expect(result.access_token).toBe('signed-token');
      expect(result.user.role.slug).toBe('user');
      expect(result.user).not.toHaveProperty('password');
    });

    it('rejects invalid credentials without signing a token', async () => {
      userService.findByEmail.mockResolvedValueOnce(createdUser);
      (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false);

      await expect(
        service.login({
          email: 'jane@example.com',
          password: 'wrong-password',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(jwtService.sign).not.toHaveBeenCalled();
    });
  });

  describe('getProfile', () => {
    it('returns the authenticated user without sensitive fields', async () => {
      const result = await service.getProfile(createdUser.id);

      expect(userService.findById).toHaveBeenCalledWith(createdUser.id);
      expect(result.user.id).toBe(createdUser.id);
      expect(result.user).not.toHaveProperty('password');
      expect(result.user).not.toHaveProperty('resetPasswordToken');
    });

    it('rejects a missing user', async () => {
      userService.findById.mockResolvedValueOnce(null);

      await expect(service.getProfile(999)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });
  });
});
