import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ResetPasswordDto } from './reset-password.dto';

const buildDto = (password: string): ResetPasswordDto =>
  plainToInstance(ResetPasswordDto, { token: 'a'.repeat(64), password });

const passwordErrors = async (password: string) => {
  const errors = await validate(buildDto(password));
  return errors.filter((error) => error.property === 'password');
};

describe('ResetPasswordDto password strength', () => {
  it('rejects passwords shorter than 8 characters', async () => {
    expect((await passwordErrors('a1b2c3')).length).toBeGreaterThan(0);
  });

  it('rejects passwords without a number', async () => {
    expect((await passwordErrors('abcdefgh')).length).toBeGreaterThan(0);
  });

  it('rejects passwords without a letter', async () => {
    expect((await passwordErrors('12345678')).length).toBeGreaterThan(0);
  });

  it('accepts a password with letters, numbers and 8+ characters', async () => {
    expect(await passwordErrors('password123')).toHaveLength(0);
  });
});
