import { MigrationInterface, QueryRunner } from 'typeorm';

export class SpinnerManagementSchema1797033600000 implements MigrationInterface {
  name = 'SpinnerManagementSchema1797033600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "spinners"
        ADD COLUMN "total_amount" numeric(12,2),
        ADD COLUMN "start_date" date,
        ADD COLUMN "end_date" date,
        ADD COLUMN "deleted_by" integer
    `);
    await queryRunner.query(
      'ALTER TABLE "spinners" ALTER COLUMN "base_amount" DROP NOT NULL',
    );
    await queryRunner.query(
      'ALTER TABLE "spinners" ALTER COLUMN "set_amount" DROP NOT NULL',
    );
    await queryRunner.query(`
      ALTER TABLE "spinners"
        ADD CONSTRAINT "spinners_total_amount_check" CHECK ("total_amount" IS NULL OR "total_amount" >= 0),
        ADD CONSTRAINT "spinners_date_range_check" CHECK ("start_date" IS NULL OR "end_date" IS NULL OR "start_date" <= "end_date"),
        ADD CONSTRAINT "spinners_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
    `);
    await queryRunner.query(
      'CREATE INDEX "spinners_deleted_by_idx" ON "spinners" ("deleted_by")',
    );
    await queryRunner.query(
      'CREATE INDEX "spinners_eligibility_idx" ON "spinners" ("deleted_at", "active_status", "start_date", "end_date")',
    );

    await queryRunner.query(
      'ALTER TABLE "spinner_colors" ADD COLUMN "hex_code" character varying(7)',
    );
    await queryRunner.query(`
      UPDATE "spinner_colors"
      SET "hex_code" = CASE "color_slug"
        WHEN 'red' THEN '#FF3B30'
        WHEN 'orange' THEN '#FF9500'
        WHEN 'yellow' THEN '#FFCC00'
        WHEN 'green' THEN '#4CD964'
        WHEN 'light-blue' THEN '#5AC8FA'
        WHEN 'blue' THEN '#007AFF'
        WHEN 'indigo' THEN '#5856D6'
        WHEN 'pink' THEN '#FF2D55'
        WHEN 'purple' THEN '#AF52DE'
      END
      WHERE "hex_code" IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "spinner_colors"
        ADD CONSTRAINT "spinner_colors_hex_code_check" CHECK ("hex_code" IS NULL OR "hex_code" ~ '^#[0-9A-Fa-f]{6}$')
    `);

    await queryRunner.query(`
      CREATE TABLE "spinner_color_assignments" (
        "id" SERIAL NOT NULL,
        "spinner_id" integer NOT NULL,
        "color_id" integer NOT NULL,
        "amount" numeric(12,2) NOT NULL,
        "position" smallint NOT NULL,
        "is_winning_color" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "spinner_color_assignments_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "spinner_color_assignments_spinner_color_key" UNIQUE ("spinner_id", "color_id"),
        CONSTRAINT "spinner_color_assignments_spinner_position_key" UNIQUE ("spinner_id", "position"),
        CONSTRAINT "spinner_color_assignments_amount_check" CHECK ("amount" >= 0),
        CONSTRAINT "spinner_color_assignments_position_check" CHECK ("position" BETWEEN 1 AND 7),
        CONSTRAINT "spinner_color_assignments_spinner_id_fkey" FOREIGN KEY ("spinner_id") REFERENCES "spinners"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "spinner_color_assignments_color_id_fkey" FOREIGN KEY ("color_id") REFERENCES "spinner_colors"("id") ON DELETE RESTRICT ON UPDATE CASCADE
      )
    `);
    await queryRunner.query(
      'CREATE INDEX "spinner_color_assignments_spinner_id_idx" ON "spinner_color_assignments" ("spinner_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "spinner_color_assignments_color_id_idx" ON "spinner_color_assignments" ("color_id")',
    );
    await queryRunner.query(`
      CREATE UNIQUE INDEX "spinner_color_assignments_one_winner_idx"
      ON "spinner_color_assignments" ("spinner_id")
      WHERE "is_winning_color" = true
    `);

    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        ADD COLUMN "spin_group_id" uuid,
        ADD COLUMN "winning_color_id" integer,
        ADD COLUMN "is_winning_result" boolean NOT NULL DEFAULT false
    `);
    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        ADD CONSTRAINT "selected_spinner_values_winning_color_id_fkey" FOREIGN KEY ("winning_color_id") REFERENCES "spinner_colors"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        ADD CONSTRAINT "selected_spinner_values_winning_result_check" CHECK (
          "is_winning_result" = false OR ("spin_group_id" IS NOT NULL AND "winning_color_id" IS NOT NULL)
        )
    `);
    await queryRunner.query(
      'CREATE INDEX "selected_spinner_values_spin_group_id_idx" ON "selected_spinner_values" ("spin_group_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "selected_spinner_values_winning_color_id_idx" ON "selected_spinner_values" ("winning_color_id")',
    );
    await queryRunner.query(`
      CREATE UNIQUE INDEX "selected_spinner_values_one_winner_per_spin_idx"
      ON "selected_spinner_values" ("spin_group_id")
      WHERE "is_winning_result" = true
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX "selected_spinner_values_one_winner_per_spin_idx"',
    );
    await queryRunner.query(
      'DROP INDEX "selected_spinner_values_winning_color_id_idx"',
    );
    await queryRunner.query(
      'DROP INDEX "selected_spinner_values_spin_group_id_idx"',
    );
    await queryRunner.query(
      'ALTER TABLE "selected_spinner_values" DROP CONSTRAINT "selected_spinner_values_winning_result_check"',
    );
    await queryRunner.query(
      'ALTER TABLE "selected_spinner_values" DROP CONSTRAINT "selected_spinner_values_winning_color_id_fkey"',
    );
    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        DROP COLUMN "is_winning_result",
        DROP COLUMN "winning_color_id",
        DROP COLUMN "spin_group_id"
    `);

    await queryRunner.query('DROP TABLE "spinner_color_assignments"');

    await queryRunner.query('DROP INDEX "spinners_eligibility_idx"');
    await queryRunner.query('DROP INDEX "spinners_deleted_by_idx"');
    await queryRunner.query(
      'ALTER TABLE "spinners" DROP CONSTRAINT "spinners_deleted_by_fkey"',
    );
    await queryRunner.query(
      'ALTER TABLE "spinners" DROP CONSTRAINT "spinners_date_range_check"',
    );
    await queryRunner.query(
      'ALTER TABLE "spinners" DROP CONSTRAINT "spinners_total_amount_check"',
    );
    await queryRunner.query(`
      ALTER TABLE "spinners"
        DROP COLUMN "deleted_by",
        DROP COLUMN "end_date",
        DROP COLUMN "start_date",
        DROP COLUMN "total_amount"
    `);

    await queryRunner.query(
      'ALTER TABLE "spinner_colors" DROP CONSTRAINT "spinner_colors_hex_code_check"',
    );
    await queryRunner.query(
      'ALTER TABLE "spinner_colors" DROP COLUMN "hex_code"',
    );

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM "spinners" WHERE "base_amount" IS NULL) THEN
          ALTER TABLE "spinners" ALTER COLUMN "base_amount" SET NOT NULL;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM "spinners" WHERE "set_amount" IS NULL) THEN
          ALTER TABLE "spinners" ALTER COLUMN "set_amount" SET NOT NULL;
        END IF;
      END $$;
    `);
  }
}
