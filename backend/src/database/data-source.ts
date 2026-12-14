import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import {
  Role,
  SelectedSpinnerValue,
  Spinner,
  SpinnerAmount,
  SpinnerColor,
  SpinnerColorAssignment,
  User,
} from './entities';
import { InitialSchema1710000000000 } from './migrations/1710000000000-InitialSchema';
import { AddPasswordResetColumns1720000000000 } from './migrations/1720000000000-AddPasswordResetColumns';
import { AddUsersUpdatedAtDefault1730000000000 } from './migrations/1730000000000-AddUsersUpdatedAtDefault';
import { SpinnerManagementSchema1797033600000 } from './migrations/1797033600000-SpinnerManagementSchema';
import { AddSpinnerStartEndTime1797120000000 } from './migrations/1797120000000-AddSpinnerStartEndTime';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required');
}

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: databaseUrl,
  entities: [
    Role,
    User,
    SpinnerAmount,
    SpinnerColor,
    SpinnerColorAssignment,
    Spinner,
    SelectedSpinnerValue,
  ],
  migrations: [
    InitialSchema1710000000000,
    AddPasswordResetColumns1720000000000,
    AddUsersUpdatedAtDefault1730000000000,
    SpinnerManagementSchema1797033600000,
    AddSpinnerStartEndTime1797120000000,
  ],
  synchronize: false,
  logging: process.env.TYPEORM_LOGGING === 'true',
});

export default AppDataSource;
