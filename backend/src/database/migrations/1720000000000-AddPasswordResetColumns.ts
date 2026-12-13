import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPasswordResetColumns1720000000000 implements MigrationInterface {
  name = 'AddPasswordResetColumns1720000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "reset_password_token" TEXT',
    );
    await queryRunner.query(
      'ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "reset_password_expires" TIMESTAMP(3)',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX IF NOT EXISTS "users_reset_password_token_key" ON "users" ("reset_password_token")',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX IF EXISTS "users_reset_password_token_key"',
    );
    await queryRunner.query(
      'ALTER TABLE "users" DROP COLUMN IF EXISTS "reset_password_expires"',
    );
    await queryRunner.query(
      'ALTER TABLE "users" DROP COLUMN IF EXISTS "reset_password_token"',
    );
  }
}
