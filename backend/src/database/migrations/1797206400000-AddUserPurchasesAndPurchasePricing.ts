import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds user purchases, purchase pricing per color assignment, and purchase
 * snapshots on spin history.
 *
 * Data safety:
 * - `spinner_color_assignments.purchase_amount` defaults to 0.00 for existing
 *   rows. Historical purchase prices are unknown, so nothing is invented;
 *   admins must configure a price before the spinner can be purchased.
 * - Existing `amount` (prize) values are left untouched.
 * - Existing `selected_spinner_values` rows keep `purchase_id = NULL` and the
 *   new snapshot columns stay NULL.
 */
export class AddUserPurchasesAndPurchasePricing1797206400000 implements MigrationInterface {
  name = 'AddUserPurchasesAndPurchasePricing1797206400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "spinner_color_assignments"
        ADD COLUMN "purchase_amount" numeric(12,2) NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      ALTER TABLE "spinner_color_assignments"
        ADD CONSTRAINT "spinner_color_assignments_purchase_amount_check" CHECK ("purchase_amount" >= 0)
    `);

    await queryRunner.query(`
      CREATE TABLE "user_purchases" (
        "id" SERIAL NOT NULL,
        "user_id" integer NOT NULL,
        "spinner_id" integer NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'pending',
        "total_amount" numeric(12,2) NOT NULL,
        "currency" character varying(3) NOT NULL DEFAULT 'INR',
        "payment_reference" character varying(255),
        "paid_at" TIMESTAMP(3),
        "idempotency_key" uuid,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "deleted_at" TIMESTAMP(3),
        CONSTRAINT "user_purchases_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "user_purchases_status_check" CHECK ("status" IN ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
        CONSTRAINT "user_purchases_total_amount_check" CHECK ("total_amount" >= 0),
        CONSTRAINT "user_purchases_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
        CONSTRAINT "user_purchases_spinner_id_fkey" FOREIGN KEY ("spinner_id") REFERENCES "spinners"("id") ON DELETE RESTRICT ON UPDATE CASCADE
      )
    `);
    await queryRunner.query(
      'CREATE INDEX "user_purchases_user_created_idx" ON "user_purchases" ("user_id", "created_at")',
    );
    await queryRunner.query(
      'CREATE INDEX "user_purchases_spinner_id_idx" ON "user_purchases" ("spinner_id")',
    );
    await queryRunner.query(
      'CREATE INDEX "user_purchases_status_idx" ON "user_purchases" ("status")',
    );
    await queryRunner.query(
      'CREATE UNIQUE INDEX "user_purchases_idempotency_key_key" ON "user_purchases" ("idempotency_key") WHERE "idempotency_key" IS NOT NULL',
    );

    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        ADD COLUMN "purchase_id" integer,
        ADD COLUMN "purchase_amount" numeric(12,2),
        ADD COLUMN "prize_amount" numeric(12,2),
        ADD COLUMN "winning_prize_amount" numeric(12,2)
    `);
    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        ADD CONSTRAINT "selected_spinner_values_purchase_id_fkey"
        FOREIGN KEY ("purchase_id") REFERENCES "user_purchases"("id") ON DELETE SET NULL ON UPDATE CASCADE
    `);
    await queryRunner.query(
      'CREATE INDEX "selected_spinner_values_purchase_id_idx" ON "selected_spinner_values" ("purchase_id")',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DROP INDEX "selected_spinner_values_purchase_id_idx"',
    );
    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        DROP CONSTRAINT "selected_spinner_values_purchase_id_fkey"
    `);
    await queryRunner.query(`
      ALTER TABLE "selected_spinner_values"
        DROP COLUMN "winning_prize_amount",
        DROP COLUMN "prize_amount",
        DROP COLUMN "purchase_amount",
        DROP COLUMN "purchase_id"
    `);

    await queryRunner.query('DROP INDEX "user_purchases_idempotency_key_key"');
    await queryRunner.query('DROP INDEX "user_purchases_status_idx"');
    await queryRunner.query('DROP INDEX "user_purchases_spinner_id_idx"');
    await queryRunner.query('DROP INDEX "user_purchases_user_created_idx"');
    await queryRunner.query('DROP TABLE "user_purchases"');

    await queryRunner.query(`
      ALTER TABLE "spinner_color_assignments"
        DROP CONSTRAINT "spinner_color_assignments_purchase_amount_check"
    `);
    await queryRunner.query(`
      ALTER TABLE "spinner_color_assignments"
        DROP COLUMN "purchase_amount"
    `);
  }
}
