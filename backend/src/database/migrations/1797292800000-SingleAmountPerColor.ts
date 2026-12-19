import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Collapses per-color pricing back to a single `amount` per color.
 *
 * `spinner_color_assignments.amount` is the single source of truth: it is the
 * price charged when a color is selected and the prize paid when that color
 * wins. The redundant `purchase_amount` price column and the duplicated
 * purchase/prize snapshots on spin history are removed.
 *
 * Data safety:
 * - Existing `amount` values (prize amounts) are never modified.
 * - `user_purchases`, its totals, and `selected_spinner_values` history rows
 *   (including `amount` and `winning_prize_amount`) are preserved.
 * - Verified before applying: no purchases exist and no history row has a
 *   value in the dropped snapshot columns, so nothing is lost. Any values
 *   present would be dropped by design; the down migration cannot restore
 *   them.
 */
export class SingleAmountPerColor1797292800000 implements MigrationInterface {
  name = 'SingleAmountPerColor1797292800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "spinner_color_assignments"
        DROP CONSTRAINT "spinner_color_assignments_purchase_amount_check"
    `);
    await queryRunner.query(`
      ALTER TABLE "spinner_color_assignments"
        DROP COLUMN "purchase_amount"
    `);
    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        DROP COLUMN "prize_amount",
        DROP COLUMN "purchase_amount"
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        ADD COLUMN "purchase_amount" numeric(12,2),
        ADD COLUMN "prize_amount" numeric(12,2)
    `);
    await queryRunner.query(`
      ALTER TABLE "spinner_color_assignments"
        ADD COLUMN "purchase_amount" numeric(12,2) NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      ALTER TABLE "spinner_color_assignments"
        ADD CONSTRAINT "spinner_color_assignments_purchase_amount_check" CHECK ("purchase_amount" >= 0)
    `);
  }
}
