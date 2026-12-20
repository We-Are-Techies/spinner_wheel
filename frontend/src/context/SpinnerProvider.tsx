import React, { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { SpinnerContext } from './spinnerContext';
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
import { getApiErrorMessage } from '../components/auth/authErrors';

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

interface ApiPurchaseRecord {
  id: number;
  userId: number;
  spinnerId: number;
  selectedColor: number;
  amount: string;
  winningColorId: number | null;
  isWinningResult: boolean;
  spinGroupId: string | null;
  createdAt: string;
  user?: { id: number; email: string } | null;
  color?: SpinnerColor | null;
  winningColor?: SpinnerColor | null;
  spinner?: { id: number; spinnerName: string } | null;
}

interface ApiRequestOptions {
  method?: string;
  body?: unknown;
  authenticated?: boolean;
}

async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.authenticated !== false && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body:
      options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(payload, 'Request failed. Please try again.'),
    );
  }
  return payload as T;
}

function mapPurchase(record: ApiPurchaseRecord): Purchase {
  return {
    id: record.id,
    userId: record.userId,
    userEmail: record.user?.email ?? 'Unknown user',
    spinnerId: record.spinnerId,
    spinnerName: record.spinner?.spinnerName ?? 'Unknown spinner',
    amount: Number(record.amount),
    selectedColorId: record.selectedColor,
    selectedColorName: record.color?.colorName ?? 'Unknown color',
    selectedColorHex: record.color?.hexCode ?? null,
    winningColorId: record.winningColorId ?? null,
    winningColorName: record.winningColor?.colorName ?? '',
    isWinningResult: record.isWinningResult,
    spinGroupId: record.spinGroupId ?? null,
    timestamp: record.createdAt,
  };
}

export const SpinnerProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [spinners, setSpinners] = useState<Spinner[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [spinnerColors, setSpinnerColors] = useState<SpinnerColor[]>([]);

  const fetchSpinnerColors = useCallback(async (): Promise<SpinnerColor[]> => {
    const colors = await apiRequest<SpinnerColor[]>('/spinner-colors', {
      authenticated: false,
    });
    setSpinnerColors(colors);
    return colors;
  }, []);

  const fetchSpinners = useCallback(async (): Promise<Spinner[]> => {
    const data = await apiRequest<Spinner[]>('/spinners', {
      authenticated: false,
    });
    setSpinners(data);
    return data;
  }, []);

  const fetchAdminSpinners = useCallback(async (): Promise<Spinner[]> => {
    const data = await apiRequest<Spinner[]>('/spinners/admin');
    setSpinners(data);
    return data;
  }, []);

  const fetchPurchases = useCallback(async (): Promise<Purchase[]> => {
    const data = await apiRequest<ApiPurchaseRecord[]>(
      '/selected-spinner-values',
    );
    const mapped = data.map(mapPurchase);
    setPurchases(mapped);
    return mapped;
  }, []);

  const createSpinner = useCallback(
    async (input: CreateSpinnerInput): Promise<Spinner> => {
      const created = await apiRequest<Spinner>('/spinners', {
        method: 'POST',
        body: input,
      });
      await fetchAdminSpinners();
      return created;
    },
    [fetchAdminSpinners],
  );

  const updateSpinner = useCallback(
    async (id: number, input: UpdateSpinnerInput): Promise<Spinner> => {
      const updated = await apiRequest<Spinner>(`/spinners/${id}`, {
        method: 'PATCH',
        body: input,
      });
      await fetchAdminSpinners();
      return updated;
    },
    [fetchAdminSpinners],
  );

  const updateSpinnerStatus = useCallback(
    async (id: number, activeStatus: boolean): Promise<Spinner> => {
      const updated = await apiRequest<Spinner>(`/spinners/${id}/status`, {
        method: 'PATCH',
        body: { activeStatus },
      });
      await fetchAdminSpinners();
      return updated;
    },
    [fetchAdminSpinners],
  );

  const deleteSpinner = useCallback(
    async (id: number): Promise<void> => {
      await apiRequest<unknown>(`/spinners/${id}`, { method: 'DELETE' });
      await fetchAdminSpinners();
    },
    [fetchAdminSpinners],
  );

  const recordSpin = useCallback(
    async (selection: SpinSelectionInput): Promise<SpinResult> => {
      return apiRequest<SpinResult>('/selected-spinner-values', {
        method: 'POST',
        body: selection,
      });
    },
    [],
  );

  const recordBulkSpins = useCallback(
    async (selections: SpinSelectionInput[]): Promise<BulkSpinResult> => {
      return apiRequest<BulkSpinResult>('/selected-spinner-values/bulk', {
        method: 'POST',
        body: { selections },
      });
    },
    [],
  );

  const createPurchase = useCallback(
    async (input: CreatePurchaseInput): Promise<UserPurchase> => {
      return apiRequest<UserPurchase>('/purchases', {
        method: 'POST',
        body: input,
      });
    },
    [],
  );

  const fetchMyPurchases = useCallback(async (): Promise<UserPurchase[]> => {
    return apiRequest<UserPurchase[]>('/purchases/me');
  }, []);

  const value = useMemo(
    () => ({
      spinners,
      purchases,
      spinnerColors,
      fetchSpinnerColors,
      fetchSpinners,
      fetchAdminSpinners,
      fetchPurchases,
      createSpinner,
      updateSpinner,
      updateSpinnerStatus,
      deleteSpinner,
      recordSpin,
      recordBulkSpins,
      createPurchase,
      fetchMyPurchases,
    }),
    [
      spinners,
      purchases,
      spinnerColors,
      fetchSpinnerColors,
      fetchSpinners,
      fetchAdminSpinners,
      fetchPurchases,
      createSpinner,
      updateSpinner,
      updateSpinnerStatus,
      deleteSpinner,
      recordSpin,
      recordBulkSpins,
      createPurchase,
      fetchMyPurchases,
    ],
  );

  return (
    <SpinnerContext.Provider value={value}>{children}</SpinnerContext.Provider>
  );
};
