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
import { User } from './user.entity';
import { SelectedSpinnerValue } from './selected-spinner-value.entity';
import { SpinnerColorAssignment } from './spinner-color-assignment.entity';
import { UserPurchase } from './user-purchase.entity';
import { decimalTransformer } from './decimal.transformer';

@Entity({ name: 'spinners' })
@Check(
  'spinners_total_amount_check',
  '"total_amount" IS NULL OR "total_amount" >= 0',
)
@Check(
  'spinners_date_range_check',
  '"start_date" IS NULL OR "end_date" IS NULL OR "start_date" <= "end_date"',
)
@Check(
  'spinners_datetime_range_check',
  '"start_date" IS NULL OR "end_date" IS NULL OR "start_date" < "end_date" OR ("start_date" = "end_date" AND ("start_time" IS NULL OR "end_time" IS NULL OR "start_time" <= "end_time"))',
)
export class Spinner {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'spinner_name' })
  spinnerName: string;

  @Column({ name: 'base_amount', type: 'double precision', nullable: true })
  baseAmount?: number | null;

  @Column({ name: 'set_amount', type: 'double precision', nullable: true })
  setAmount?: number | null;

  @Column({
    name: 'total_amount',
    type: 'numeric',
    precision: 12,
    scale: 2,
    nullable: true,
    transformer: decimalTransformer,
  })
  totalAmount?: number | null;

  @Column({ name: 'start_date', type: 'date', nullable: true })
  startDate?: string | null;

  @Column({ name: 'end_date', type: 'date', nullable: true })
  endDate?: string | null;

  @Column({ name: 'start_time', type: 'time', nullable: true })
  startTime?: string | null;

  @Column({ name: 'end_time', type: 'time', nullable: true })
  endTime?: string | null;

  @Column({ name: 'user_id', nullable: true })
  userId?: number;

  @ManyToOne(() => User, (user) => user.spinners, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'active_status', default: true })
  activeStatus: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt?: Date;

  @Index()
  @Column({ name: 'deleted_by', nullable: true })
  deletedById?: number | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'deleted_by' })
  deletedBy?: User | null;

  @OneToMany(() => SelectedSpinnerValue, (value) => value.spinner)
  selectedSpinnerValues: SelectedSpinnerValue[];

  @OneToMany(() => SpinnerColorAssignment, (assignment) => assignment.spinner)
  colorAssignments: SpinnerColorAssignment[];

  @OneToMany(() => UserPurchase, (purchase) => purchase.spinner)
  purchases: UserPurchase[];
}
