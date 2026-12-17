export interface ColumnWidths {
  proto: number;
  process: number;
  target: number;
  port: number;
  rate: number;
}

/** One blank column between cells keeps truncated text away from its neighbour. */
export const GAP = ' ';

const PROTO = 5;
const PORT = 5;
/** Fits "↓ 999.9 KB/s". */
const RATE = 12;
const GAPS = 4;
/** App padding (2) plus one spare column so the last cell never wraps. */
const MARGIN = 3;
const MIN_PROCESS = 12;
const MAX_PROCESS = 28;
const MIN_TARGET = 16;
const PROCESS_SHARE = 0.35;

/** PROCESS and TARGET split whatever width PROTO, PORT and RATE leave over. */
export function columnWidths(terminalWidth: number): ColumnWidths {
  const fixed = PROTO + PORT + RATE + GAPS + MARGIN;
  const flexible = Math.max(MIN_PROCESS + MIN_TARGET, terminalWidth - fixed);
  const wanted = Math.round(flexible * PROCESS_SHARE);
  const process = Math.min(MAX_PROCESS, Math.max(MIN_PROCESS, wanted));
  return { proto: PROTO, process, target: flexible - process, port: PORT, rate: RATE };
}
