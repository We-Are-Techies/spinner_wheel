import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';
import { UserService } from '../user/user.service';
import { RoleService } from '../role/role.service';
import { MailService } from '../mail/mail.service';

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
    softDelete: jest.Mock;
    findByResetTokenHash: jest.Mock;
    setResetToken: jest.Mock;
    updatePasswordAndClearResetToken: jest.Mock;
  };
  let roleService: {
    findBySlug: jest.Mock;
    findById: jest.Mock;
    findAll: jest.Mock;
  };
  let jwtService: { sign: jest.Mock };
  let mailService: { sendPasswordResetEmail: jest.Mock };
  let configService: { get: jest.Mock };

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
      findById: jest.fn(),
      create: jest.fn().mockResolvedValue(createdUser),
      softDelete: jest.fn(),
      findByResetTokenHash: jest.fn(),
      setResetToken: jest.fn().mockResolvedValue(undefined),
      updatePasswordAndClearResetToken: jest
        .fn()
        .mockResolvedValue(undefined),
    };
    roleService = {
      findBySlug: jest.fn().mockResolvedValue(userRole),
      findById: jest.fn(),
      findAll: jest.fn(),
    };
    jwtService = { sign: jest.fn().mockReturnValue('signed-token') };
    mailService = {
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    };
    configService = {
      get: jest.fn().mockReturnValue('http://localhost:5173'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: userService },
        { provide: RoleService, useValue: roleService },
        { provide: JwtService, useValue: jwtService },
        { provide: MailService, useValue: mailService },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('registration role handling', () => {
    it('assigns the user role to public registrations', async () => {
      const result = await service.register({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'password123',
      });

      expect(roleService.findBySlug).toHaveBeenCalledTimes(1);
      expect(roleService.findBySlug).toHaveBeenCalledWith('user');
      expect(userService.create).toHaveBeenCalledWith(
        expect.objectContaining({ roleId: userRole.id }),
      );
      expect(result.user.role.slug).toBe('user');
    });

    it('ignores client-supplied role fields and never assigns admin/super_admin', async () => {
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
      expect(userService.create).toHaveBeenCalledWith(
        expect.objectContaining({ roleId: userRole.id }),
      );
      expect(userService.create).not.toHaveBeenCalledWith(
        expect.objectContaining({ roleId: 1 }),
      );
      expect(result.user.role.slug).toBe('user');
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

  describe('forgotPassword', () => {
    it('returns a generic message for unknown emails without storing a token or sending mail', async () => {
      userService.findByEmail.mockResolvedValueOnce(null);

      const result = await service.forgotPassword({
        email: 'unknown@example.com',
      });

      expect(result).toEqual({
        success: true,
        message:
          'If an account with that email exists, a password reset link has been sent.',
      });
      expect(userService.setResetToken).not.toHaveBeenCalled();
      expect(mailService.sendPasswordResetEmail).not.toHaveBeenCalled();
    });

    it('stores only a hash of the token, sets a ~15 minute expiry, emails the link, and never returns the token', async () => {
      userService.findByEmail.mockResolvedValueOnce({
        id: 7,
        email: 'jane@example.com',
        deletedAt: null,
      });

      const before = Date.now();
      const result = await service.forgotPassword({
        email: 'jane@example.com',
      });
      const after = Date.now();

      expect(userService.setResetToken).toHaveBeenCalledTimes(1);
      const [userId, storedHash, expiresAt] = userService.setResetToken.mock
        .calls[0] as [number, string, Date];
      expect(userId).toBe(7);
      expect(expiresAt.getTime()).toBeGreaterThanOrEqual(
        before + 15 * 60 * 1000,
      );
      expect(expiresAt.getTime()).toBeLessThanOrEqual(after + 15 * 60 * 1000);

      expect(mailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
      const [emailTo, resetUrl] = mailService.sendPasswordResetEmail.mock
        .calls[0] as [string, string];
      expect(emailTo).toBe('jane@example.com');

      const rawToken = new URL(resetUrl).searchParams.get('token');
      expect(rawToken).toBeTruthy();

      const expectedHash = createHash('sha256')
        .update(rawToken as string)
        .digest('hex');
      expect(storedHash).toBe(expectedHash);
      expect(storedHash).not.toBe(rawToken);

      expect(JSON.stringify(result)).not.toContain(rawToken);
    });

    it('still returns the generic message when email delivery fails', async () => {
      userService.findByEmail.mockResolvedValueOnce({
        id: 7,
        email: 'jane@example.com',
        deletedAt: null,
      });
      mailService.sendPasswordResetEmail.mockRejectedValueOnce(
        new Error('SMTP down'),
      );

      const result = await service.forgotPassword({
        email: 'jane@example.com',
      });

      expect(result.success).toBe(true);
      expect(result.message).toBe(
        'If an account with that email exists, a password reset link has been sent.',
      );
    });
  });

  describe('resetPassword', () => {
    const rawToken = 'a'.repeat(64);
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    it('hashes the new password, clears the token, and succeeds for a valid unexpired token', async () => {
      userService.findByResetTokenHash.mockResolvedValueOnce({
        id: 7,
        email: 'jane@example.com',
        deletedAt: null,
        resetPasswordExpires: new Date(Date.now() + 60 * 1000),
      });

      const result = await service.resetPassword({
        token: rawToken,
        password: 'newpassword123',
      });

      expect(userService.findByResetTokenHash).toHaveBeenCalledWith(tokenHash);
      expect(userService.updatePasswordAndClearResetToken).toHaveBeenCalledWith(
        7,
        'hashed-password',
      );
      expect(result).toEqual({
        success: true,
        message: 'Password has been reset successfully',
      });
    });

    it('rejects an expired token without changing the password', async () => {
      userService.findByResetTokenHash.mockResolvedValueOnce({
        id: 7,
        deletedAt: null,
        resetPasswordExpires: new Date(Date.now() - 1000),
      });

      await expect(
        service.resetPassword({
          token: rawToken,
          password: 'newpassword123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        userService.updatePasswordAndClearResetToken,
      ).not.toHaveBeenCalled();
    });

    it('rejects an unknown or already-used token without changing the password', async () => {
      userService.findByResetTokenHash.mockResolvedValueOnce(null);

      await expect(
        service.resetPassword({
          token: 'not-a-real-token',
          password: 'newpassword123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        userService.updatePasswordAndClearResetToken,
      ).not.toHaveBeenCalled();
    });

    it('rejects a token belonging to a soft-deleted user', async () => {
      userService.findByResetTokenHash.mockResolvedValueOnce({
        id: 7,
        deletedAt: new Date(),
        resetPasswordExpires: new Date(Date.now() + 60 * 1000),
      });

      await expect(
        service.resetPassword({
          token: rawToken,
          password: 'newpassword123',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
