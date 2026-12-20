import { createContext } from 'react';
import type {
  BulkSpinResult,
  CreatePurchaseInput,
  CreateSpinnerInput,
  Purchase,
  SpinResult,
  SpinSelectionInput,
  Spinner,
  SpinnerColor,
  UpdateSpinnerInput,
  UserPurchase,
} from './spinnerTypes';

export interface SpinnerContextType {
  spinners: Spinner[];
  purchases: Purchase[];
  spinnerColors: SpinnerColor[];
  fetchSpinnerColors: () => Promise<SpinnerColor[]>;
  fetchSpinners: () => Promise<Spinner[]>;
  fetchAdminSpinners: () => Promise<Spinner[]>;
  fetchPurchases: () => Promise<Purchase[]>;
  createSpinner: (input: CreateSpinnerInput) => Promise<Spinner>;
  updateSpinner: (id: number, input: UpdateSpinnerInput) => Promise<Spinner>;
  updateSpinnerStatus: (id: number, activeStatus: boolean) => Promise<Spinner>;
  deleteSpinner: (id: number) => Promise<void>;
  recordSpin: (selection: SpinSelectionInput) => Promise<SpinResult>;
  recordBulkSpins: (selections: SpinSelectionInput[]) => Promise<BulkSpinResult>;
  createPurchase: (input: CreatePurchaseInput) => Promise<UserPurchase>;
  fetchMyPurchases: () => Promise<UserPurchase[]>;
}

export const SpinnerContext = createContext<SpinnerContextType | undefined>(
  undefined,
);
