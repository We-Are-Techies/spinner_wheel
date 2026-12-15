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
  winningAmount: number;
  isWinner: boolean;
  selections: SpinSelectionResult[];
}

export interface BulkSpinResult {
  results: SpinResult[];
  count: number;
}
