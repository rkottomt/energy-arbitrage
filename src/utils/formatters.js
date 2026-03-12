import { format, formatDistanceToNow, parseISO } from 'date-fns';

export function formatPrice(price) {
  if (price == null || isNaN(price)) return '—';
  const sign = price >= 0 ? '' : '-';
  return `${sign}$${Math.abs(price).toFixed(2)}`;
}

export function formatSpread(spread) {
  if (spread == null || isNaN(spread)) return '—';
  const sign = spread > 0 ? '+' : '';
  return `${sign}$${spread.toFixed(2)}`;
}

export function formatMWhPrice(price) {
  if (price == null || isNaN(price)) return '—';
  return `$${price.toFixed(2)}/MWh`;
}

export function formatPnL(value) {
  if (value == null || isNaN(value)) return '—';
  const sign = value >= 0 ? '+' : '';
  return `${sign}$${value.toFixed(2)}`;
}

export function formatPercent(value) {
  if (value == null || isNaN(value)) return '—';
  return `${(value * 100).toFixed(1)}%`;
}

export function formatTimestamp(date) {
  if (!date) return '—';
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'MMM d, yyyy HH:mm');
}

export function formatRelativeTime(date) {
  if (!date) return '—';
  const d = typeof date === 'string' ? parseISO(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

export function formatDateShort(date) {
  if (!date) return '—';
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'MM/dd');
}

export function formatHour(hour) {
  if (hour == null) return '—';
  const h = hour % 24;
  if (h === 0) return '12 AM';
  if (h === 12) return '12 PM';
  return h < 12 ? `${h} AM` : `${h - 12} PM`;
}

export const REGION_LABELS = {
  NYISO: 'NYISO',
  PJM: 'PJM',
  MISO: 'MISO',
  CAISO: 'CISO',
  ERCOT: 'ERCO',
  ISONE: 'ISNE',
};

export const REGION_FULL_NAMES = {
  NYISO: 'New York ISO',
  PJM: 'PJM Interconnection',
  MISO: 'Midcontinent ISO',
  CAISO: 'California ISO',
  ERCOT: 'Electric Reliability Council of Texas',
  ISONE: 'ISO New England',
};

export const REGIONS = ['NYISO', 'PJM', 'MISO', 'CAISO', 'ERCOT', 'ISONE'];
