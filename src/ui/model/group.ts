import type { Connection } from '../../types.js';
import type { DirectionChoice } from './state.js';

/** One table line: a group of connections prepared for display. */
export interface Row {
  key: string;
  protocol: Connection['protocol'];
  process: string;
  /** Host as shown (possibly shortened by smart-domain). */
  host: string;
  port: number;
  /** How many raw connections were merged into this row. */
  count: number;
  inPerSec: number;
  outPerSec: number;
  /** Session total (in + out) in bytes. */
  total: number;
  direction: Connection['direction'];
}

export interface RowRate {
  value: number;
  arrow: '↓' | '↑' | ' ';
}

/** Default alert level: 1 MB/s. */
export const DEFAULT_ALERT_BYTES_PER_SEC = 1024 * 1024;

/** True when the row's combined rate reaches the alert threshold (0 or less disables it). */
export function exceedsThreshold(row: Row, bytesPerSec: number): boolean {
  if (!(bytesPerSec > 0)) return false;
  return row.inPerSec + row.outPerSec >= bytesPerSec;
}

/** The rate to show: matches the direction filter, else the dominant direction. */
export function rowRate(row: Row, direction: DirectionChoice): RowRate {
  if (direction === 'in') return { value: row.inPerSec, arrow: '↓' };
  if (direction === 'out') return { value: row.outPerSec, arrow: '↑' };
  const total = row.inPerSec + row.outPerSec;
  if (total === 0) return { value: 0, arrow: ' ' };
  return { value: total, arrow: row.inPerSec >= row.outPerSec ? '↓' : '↑' };
}
