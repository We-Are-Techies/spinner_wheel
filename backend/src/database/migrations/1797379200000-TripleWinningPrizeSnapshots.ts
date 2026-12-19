import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Aligns historical spin/purchase prize snapshots with the 3× prize rule.
 *
 * `selected_spinner_values.winning_prize_amount` previously stored the
 * winning colour's amount (1×). The customer still pays only the selected
 * colour's purchase amount stored in `amount`; the winning prize is now 3×
 * that amount. Every history row is preserved and only non-null prize
 * snapshots are scaled in place, so old receipts show the same 3× prize
 * recorded by new purchases.
 *
 * Data safety:
 * - No rows or columns are deleted.
 * - `selected_spinner_values.amount` (the purchase amount snapshot) is
 *   untouched.
 * - NULL prize snapshots stay NULL.
 * - The down migration divides the snapshot by 3 to restore the prior 1×
 *   scale. It assumes no new 3× snapshots were written before rollback.
 */
export class TripleWinningPrizeSnapshots1797379200000 implements MigrationInterface {
  name = 'TripleWinningPrizeSnapshots1797379200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "selected_spinner_values"
      SET "winning_prize_amount" = "winning_prize_amount" * 3
      WHERE "winning_prize_amount" IS NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE "selected_spinner_values"
      SET "winning_prize_amount" = "winning_prize_amount" / 3
      WHERE "winning_prize_amount" IS NOT NULL
    `);
  }
}
