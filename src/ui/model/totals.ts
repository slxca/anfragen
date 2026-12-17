import type { Connection } from '../../types.js';

export interface Totals {
  count: number;
  inPerSec: number;
  outPerSec: number;
}

/** Sums throughput over the given connections. */
export function computeTotals(connections: readonly Connection[]): Totals {
  return {
    count: connections.length,
    inPerSec: connections.reduce((sum, c) => sum + c.bytesInPerSec, 0),
    outPerSec: connections.reduce((sum, c) => sum + c.bytesOutPerSec, 0),
  };
}
