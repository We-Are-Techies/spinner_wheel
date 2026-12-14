import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSpinnerStartEndTime1797120000000 implements MigrationInterface {
  name = 'AddSpinnerStartEndTime1797120000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "spinners"
        ADD COLUMN "start_time" time,
        ADD COLUMN "end_time" time
    `);
    await queryRunner.query(`
      ALTER TABLE "spinners"
        ADD CONSTRAINT "spinners_datetime_range_check" CHECK (
          "start_date" IS NULL
          OR "end_date" IS NULL
          OR "start_date" < "end_date"
          OR (
            "start_date" = "end_date"
            AND (
              "start_time" IS NULL
              OR "end_time" IS NULL
              OR "start_time" <= "end_time"
            )
          )
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "spinners" DROP CONSTRAINT "spinners_datetime_range_check"',
    );
    await queryRunner.query(`
      ALTER TABLE "spinners"
        DROP COLUMN "end_time",
        DROP COLUMN "start_time"
    `);
  }
}
