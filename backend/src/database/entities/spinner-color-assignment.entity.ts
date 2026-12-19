import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { SpinnerColor } from './spinner-color.entity';
import { Spinner } from './spinner.entity';
import { decimalTransformer } from './decimal.transformer';

@Entity({ name: 'spinner_color_assignments' })
@Unique('spinner_color_assignments_spinner_color_key', ['spinnerId', 'colorId'])
@Unique('spinner_color_assignments_spinner_position_key', [
  'spinnerId',
  'position',
])
@Check('spinner_color_assignments_amount_check', '"amount" >= 0')
@Check('spinner_color_assignments_position_check', '"position" BETWEEN 1 AND 7')
export class SpinnerColorAssignment {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: 'spinner_id' })
  spinnerId: number;

  @ManyToOne(() => Spinner, (spinner) => spinner.colorAssignments, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'spinner_id' })
  spinner: Spinner;

  @Index()
  @Column({ name: 'color_id' })
  colorId: number;

  @ManyToOne(() => SpinnerColor, (color) => color.colorAssignments, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'color_id' })
  color: SpinnerColor;

  /** The single amount for this color: charged on select, paid on win. */
  @Column({
    type: 'numeric',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  amount: number;

  @Column({ type: 'smallint' })
  position: number;

  @Column({ name: 'is_winning_color', default: false })
  isWinningColor: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
