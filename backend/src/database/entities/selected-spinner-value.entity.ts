import {
  Check,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { decimalTransformer } from './decimal.transformer';
import { Spinner } from './spinner.entity';
import { SpinnerColor } from './spinner-color.entity';
import { User } from './user.entity';
import { UserPurchase } from './user-purchase.entity';

@Entity({ name: 'selected_spinner_values' })
@Check(
  'selected_spinner_values_winning_result_check',
  '"is_winning_result" = false OR ("spin_group_id" IS NOT NULL AND "winning_color_id" IS NOT NULL)',
)
export class SelectedSpinnerValue {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  userId: number;

  @Column({ name: 'selected_color' })
  selectedColor: number;

  @Column({ type: 'varchar', length: 255 })
  amount: string;

  @Column({ name: 'spinner_id' })
  spinnerId: number;

  @Index()
  @Column({ name: 'spin_group_id', type: 'uuid', nullable: true })
  spinGroupId?: string | null;

  @Column({ name: 'winning_color_id', nullable: true })
  winningColorId?: number | null;

  @Column({ name: 'is_winning_result', default: false })
  isWinningResult: boolean;

  @Index()
  @Column({ name: 'purchase_id', nullable: true })
  purchaseId?: number | null;

  @ManyToOne(() => UserPurchase, (purchase) => purchase.values, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'purchase_id' })
  purchase?: UserPurchase | null;

  /** Snapshot of the 3× winning prize for this spin. */
  @Column({
    name: 'winning_prize_amount',
    type: 'numeric',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  winningPrizeAmount?: number | null;

  @ManyToOne(() => User, (user) => user.selectedSpinnerValues, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => SpinnerColor, (color) => color.selectedSpinnerValues, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'selected_color' })
  color: SpinnerColor;

  @ManyToOne(() => SpinnerColor, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'winning_color_id' })
  winningColor?: SpinnerColor | null;

  @ManyToOne(() => Spinner, (spinner) => spinner.selectedSpinnerValues, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'spinner_id' })
  spinner: Spinner;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;
}
