export interface SpinnerColor {
  id: number;
  colorName: string;
  colorSlug: string;
  hexCode: string | null;
}

export interface SpinnerColorAssignment {
  id: number;
  colorId: number;
  amount: number;
  position: number;
  /** Only present on admin responses. Public responses never include it. */
  isWinningColor?: boolean;
  color: SpinnerColor | null;
}

export interface Spinner {
  id: number;
  spinnerName: string;
  totalAmount: number | null;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  activeStatus: boolean;
  createdAt: string;
  updatedAt: string;
  /** Only present on admin responses. */
  userId?: number;
  colorAssignments: SpinnerColorAssignment[];
}

export interface Purchase {
  id: number;
  userId: number;
  userEmail: string;
  spinnerId: number;
  spinnerName: string;
  amount: number;
  selectedColorId: number;
  selectedColorName: string;
  selectedColorHex: string | null;
  winningColorId: number | null;
  winningColorName: string;
  isWinningResult: boolean;
  spinGroupId: string | null;
  timestamp: string;
}

export interface SpinnerAssignmentInput {
  colorId: number;
  amount: number;
  position: number;
  isWinningColor: boolean;
}

export interface CreateSpinnerInput {
  spinnerName: string;
  totalAmount: number;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  activeStatus?: boolean;
  colorAssignments: SpinnerAssignmentInput[];
}

export interface UpdateSpinnerInput {
  spinnerName?: string;
  totalAmount?: number;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  activeStatus?: boolean;
  colorAssignments?: SpinnerAssignmentInput[];
}

export interface SpinSelectionInput {
  spinnerId: number;
  selectedColorIds: number[];
}

export interface SpinSelectionResult {
  id: number;
  colorId: number;
  position: number;
  amount: number;
  isWinningResult: boolean;
  color: SpinnerColor | null;
}

export interface SpinResult {
  spinGroupId: string;
  spinnerId: number;
  winningColorId: number;
  winningColor: SpinnerColor | null;
  /** 3× the winning colour's purchase amount, determined by the server. */
  winningAmount: number;
  isWinner: boolean;
  selections: SpinSelectionResult[];
}

export interface BulkSpinResult {
  results: SpinResult[];
  count: number;
}

export type PurchaseStatus =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'cancelled'
  | 'refunded';

export interface CreatePurchaseInput {
  spinnerId: number;
  selectedColorIds: number[];
  idempotencyKey?: string;
}

export interface UserPurchaseSelection {
  id: number;
  colorId: number;
  colorName: string | null;
  colorSlug: string | null;
  colorHex: string | null;
  amount: number;
  isWinningResult: boolean;
}

export interface UserPurchaseSpinner {
  id: number;
  spinnerName: string;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  activeStatus: boolean;
}

export interface UserPurchase {
  id: number;
  reference: string;
  status: PurchaseStatus;
  currency: string;
  totalAmount: number;
  paymentReference: string | null;
  paidAt: string | null;
  createdAt: string;
  spinner: UserPurchaseSpinner | null;
  winningColorId: number | null;
  winningColor: SpinnerColor | null;
  /** 3× the winning colour's purchase amount, snapshotted by the server. */
  winningPrizeAmount: number | null;
  isWinner: boolean;
  selections: UserPurchaseSelection[];
}
