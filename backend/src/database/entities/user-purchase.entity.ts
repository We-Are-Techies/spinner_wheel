import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { decimalTransformer } from './decimal.transformer';
import { SelectedSpinnerValue } from './selected-spinner-value.entity';
import { Spinner } from './spinner.entity';
import { User } from './user.entity';

export type PurchaseStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded';

export const PURCHASE_STATUSES: PurchaseStatus[] = [
  'pending',
  'paid',
  'failed',
  'cancelled',
  'refunded',
];

@Entity({ name: 'user_purchases' })
@Check(
  'user_purchases_status_check',
  `"status" IN ('pending', 'paid', 'failed', 'cancelled', 'refunded')`,
)
@Check('user_purchases_total_amount_check', '"total_amount" >= 0')
export class UserPurchase {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => User, (user) => user.purchases, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Index()
  @Column({ name: 'spinner_id' })
  spinnerId: number;

  @ManyToOne(() => Spinner, (spinner) => spinner.purchases, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'spinner_id' })
  spinner: Spinner;

  @Index()
  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: PurchaseStatus;

  @Column({
    name: 'total_amount',
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  totalAmount: number;

  @Column({ type: 'varchar', length: 3, default: 'INR' })
  currency: string;

  @Column({
    name: 'payment_reference',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  paymentReference?: string | null;

  @Column({ name: 'paid_at', type: 'timestamp', precision: 3, nullable: true })
  paidAt?: Date | null;

  @Index('user_purchases_idempotency_key_key', {
    unique: true,
    where: '"idempotency_key" IS NOT NULL',
  })
  @Column({ name: 'idempotency_key', type: 'uuid', nullable: true })
  idempotencyKey?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;

  @OneToMany(() => SelectedSpinnerValue, (value) => value.purchase)
  values: SelectedSpinnerValue[];
}
