import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUsersUpdatedAtDefault1730000000000
  implements MigrationInterface
{
  name = 'AddUsersUpdatedAtDefault1730000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "users" ALTER COLUMN "updated_at" SET DEFAULT CURRENT_TIMESTAMP',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "users" ALTER COLUMN "updated_at" DROP DEFAULT',
    );
  }
}
