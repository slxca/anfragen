import type { Connection } from '../types.js';
import type { ByteTotals } from './session-totals.js';

export type SortBy = 'rate' | 'total' | 'process' | 'target' | 'port';

/** The fields sorting needs; fits both raw and grouped connections. */
export type Sortable = Pick<
  Connection,
  'process' | 'remoteHost' | 'port' | 'bytesInPerSec' | 'bytesOutPerSec'
> &
  ByteTotals;

const rate = (c: Sortable): number => c.bytesInPerSec + c.bytesOutPerSec;
const total = (c: Sortable): number => c.totalIn + c.totalOut;
const text = (a: string, b: string): number => a.localeCompare(b, 'en', { sensitivity: 'base' });

type Comparator = (a: Sortable, b: Sortable) => number;

const COMPARATORS: Record<SortBy, Comparator> = {
  rate: (a, b) => rate(b) - rate(a),
  total: (a, b) => total(b) - total(a),
  process: (a, b) => text(a.process, b.process),
  target: (a, b) => text(a.remoteHost, b.remoteHost),
  port: (a, b) => a.port - b.port,
};

/**
 * Returns a sorted copy. Numbers sort busiest/biggest first, text and ports
 * ascending. Ties fall back to process, target, port so the order never flickers.
 */
export function sortConnections<T extends Sortable>(items: readonly T[], sortBy: SortBy): T[] {
  const primary = COMPARATORS[sortBy];
  return [...items].sort(
    (a, b) =>
      primary(a, b) ||
      text(a.process, b.process) ||
      text(a.remoteHost, b.remoteHost) ||
      a.port - b.port,
  );
}
