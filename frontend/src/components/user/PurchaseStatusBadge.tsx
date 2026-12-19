import React from 'react';
import { CircleCheck, CircleX, Clock3, RotateCcw } from 'lucide-react';
import type { PurchaseStatus } from '../../context/spinnerTypes';
import {
  purchaseStatusClassName,
  purchaseStatusLabel,
} from '../../utils/purchases';

const STATUS_ICONS: Record<
  PurchaseStatus,
  React.ComponentType<{ className?: string }>
> = {
  pending: Clock3,
  paid: CircleCheck,
  failed: CircleX,
  cancelled: CircleX,
  refunded: RotateCcw,
};

interface PurchaseStatusBadgeProps {
  status: PurchaseStatus;
  className?: string;
}

export const PurchaseStatusBadge: React.FC<PurchaseStatusBadgeProps> = ({
  status,
  className = '',
}) => {
  const Icon = STATUS_ICONS[status] ?? Clock3;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold ${purchaseStatusClassName(status)} ${className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {purchaseStatusLabel(status)}
    </span>
  );
};
