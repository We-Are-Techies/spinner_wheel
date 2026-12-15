import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { SelectedSpinnerValue } from './selected-spinner-value.entity';
import { SpinnerColorAssignment } from './spinner-color-assignment.entity';

@Entity({ name: 'spinner_colors' })
@Check(
  'spinner_colors_hex_code_check',
  '"hex_code" IS NULL OR "hex_code" ~ \'^#[0-9A-Fa-f]{6}$\'',
)
export class SpinnerColor {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'color_name' })
  colorName: string;

  @Column({ name: 'color_slug', unique: true })
  colorSlug: string;

  @Column({ name: 'hex_code', type: 'varchar', length: 7, nullable: true })
  hexCode?: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => SelectedSpinnerValue, (value) => value.color)
  selectedSpinnerValues: SelectedSpinnerValue[];

  @OneToMany(() => SpinnerColorAssignment, (assignment) => assignment.color)
  colorAssignments: SpinnerColorAssignment[];
}
