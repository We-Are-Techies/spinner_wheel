import type { ComponentType } from 'react';
import { History, Sparkles } from 'lucide-react';

export interface CustomerNavItem {
  icon: ComponentType<{ className?: string }>;
  label: string;
  path: string;
}

export const CUSTOMER_NAV_ITEMS: CustomerNavItem[] = [
  { icon: Sparkles, label: 'Play', path: '/spin-page' },
  { icon: History, label: 'Purchase History', path: '/purchases' },
];
