import type { Connection } from '../../types.js';
import type { DirectionChoice } from './state.js';

/** Connections that look identical on screen, collapsed into one line. */
export interface Row {
  key: string;
  protocol: Connection['protocol'];
  process: string;
  host: string;
  port: number;
  /** How many raw connections were merged into this row. */
  count: number;
  inPerSec: number;
  outPerSec: number;
}

export interface RowRate {
  value: number;
  arrow: '↓' | '↑' | ' ';
}

/**
 * Merges connections with the same protocol/process/host/port. Otherwise a
 * process with many sockets to one peer shows up as indistinguishable lines.
 */
export function groupConnections(connections: readonly Connection[]): Row[] {
  const rows = new Map<string, Row>();
  for (const c of connections) {
    const key = `${c.protocol}|${c.process}|${c.remoteHost}|${c.port}`;
    const row = rows.get(key);
    if (row) {
      row.count += 1;
      row.inPerSec += c.bytesInPerSec;
      row.outPerSec += c.bytesOutPerSec;
      continue;
    }
    rows.set(key, {
      key,
      protocol: c.protocol,
      process: c.process,
      host: c.remoteHost,
      port: c.port,
      count: 1,
      inPerSec: c.bytesInPerSec,
      outPerSec: c.bytesOutPerSec,
    });
  }
  return [...rows.values()];
}

/** The rate to show: matches the direction filter, else the dominant direction. */
export function rowRate(row: Row, direction: DirectionChoice): RowRate {
  if (direction === 'in') return { value: row.inPerSec, arrow: '↓' };
  if (direction === 'out') return { value: row.outPerSec, arrow: '↑' };
  const total = row.inPerSec + row.outPerSec;
  if (total === 0) return { value: 0, arrow: ' ' };
  return { value: total, arrow: row.inPerSec >= row.outPerSec ? '↓' : '↑' };
}

/** Busiest first; idle rows sink to the bottom in a stable order. */
export function sortRows(rows: readonly Row[], direction: DirectionChoice): Row[] {
  return [...rows].sort(
    (a, b) =>
      rowRate(b, direction).value - rowRate(a, direction).value || a.key.localeCompare(b.key),
  );
}
