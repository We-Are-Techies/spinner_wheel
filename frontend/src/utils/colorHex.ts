import type { SpinnerColor } from '../context/spinnerTypes';

export const FALLBACK_HEX_BY_SLUG: Record<string, string> = {
  red: '#FF3B30',
  orange: '#FF9500',
  yellow: '#FFCC00',
  green: '#4CD964',
  'light-blue': '#5AC8FA',
  blue: '#007AFF',
  indigo: '#5856D6',
  pink: '#FF2D55',
  purple: '#AF52DE',
};

export function getColorHex(color: SpinnerColor | null | undefined): string {
  return (
    color?.hexCode ??
    FALLBACK_HEX_BY_SLUG[color?.colorSlug ?? ''] ??
    '#9CA3AF'
  );
}
