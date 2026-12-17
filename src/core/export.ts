import type { Connection } from '../types.js';
import type { SessionTotals } from './session-totals.js';

export type ExportFormat = 'json' | 'csv';

/** One exported connection: its current rates and what it moved this session. */
export interface ExportRow {
  id: string;
  protocol: Connection['protocol'];
  process: string;
  pid: number;
  remoteHost: string;
  remoteIp: string;
  port: number;
  bytesInPerSec: number;
  bytesOutPerSec: number;
  totalIn: number;
  totalOut: number;
}

export interface Snapshot {
  generatedAt: string;
  totals: { count: number; bytesInPerSec: number; bytesOutPerSec: number; totalIn: number; totalOut: number };
  connections: ExportRow[];
}

const CSV_COLUMNS: readonly (keyof ExportRow)[] = [
  'id', 'protocol', 'process', 'pid', 'remoteHost', 'remoteIp', 'port',
  'bytesInPerSec', 'bytesOutPerSec', 'totalIn', 'totalOut',
];

/** Joins connections with their session totals (zero when not tracked yet). */
export function toExportRows(
  connections: readonly Connection[],
  totals: SessionTotals,
): ExportRow[] {
  return connections.map((c) => {
    const moved = totals.byConnection.get(c.id);
    return {
      id: c.id, protocol: c.protocol, process: c.process, pid: c.pid,
      remoteHost: c.remoteHost, remoteIp: c.remoteIp, port: c.port,
      bytesInPerSec: c.bytesInPerSec, bytesOutPerSec: c.bytesOutPerSec,
      totalIn: moved?.totalIn ?? 0, totalOut: moved?.totalOut ?? 0,
    };
  });
}

/** The data structure behind both the JSON file and one NDJSON line. */
export function buildSnapshot(rows: readonly ExportRow[], now: Date): Snapshot {
  const sum = (pick: (r: ExportRow) => number): number => rows.reduce((t, r) => t + pick(r), 0);
  return {
    generatedAt: now.toISOString(),
    totals: {
      count: rows.length,
      bytesInPerSec: sum((r) => r.bytesInPerSec),
      bytesOutPerSec: sum((r) => r.bytesOutPerSec),
      totalIn: sum((r) => r.totalIn),
      totalOut: sum((r) => r.totalOut),
    },
    connections: [...rows],
  };
}

/** RFC 4180: quote fields containing a comma, quote or line break. */
function csvField(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toCsv(rows: readonly ExportRow[]): string {
  const lines = rows.map((row) => CSV_COLUMNS.map((c) => csvField(row[c])).join(','));
  return [CSV_COLUMNS.join(','), ...lines].join('\n') + '\n';
}

/** Pretty JSON (one snapshot) or CSV (one line per connection). */
export function formatExport(rows: readonly ExportRow[], format: ExportFormat, now: Date): string {
  if (format === 'csv') return toCsv(rows);
  return JSON.stringify(buildSnapshot(rows, now), null, 2) + '\n';
}

/** e.g. anfragen-export-2026-12-17T22-30-05Z.json; no colons, safe on every filesystem. */
export function exportFileName(now: Date, format: ExportFormat): string {
  const stamp = now.toISOString().replace(/\.\d+Z$/, 'Z').replaceAll(':', '-');
  return `anfragen-export-${stamp}.${format}`;
}
