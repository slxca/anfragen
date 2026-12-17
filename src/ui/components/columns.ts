export interface ColumnWidths {
  dir: number;
  proto: number;
  process: number;
  target: number;
  port: number;
  rate: number;
  /** 0 when the terminal is too narrow to show the TOTAL column. */
  total: number;
}

/** One blank column between cells keeps truncated text away from its neighbour. */
export const GAP = ' ';

const DIR = 3;
const PROTO = 5;
const PORT = 5;
/** Fits "↓ 999.9 KB/s". */
const RATE = 12;
const GAPS = 5;
/** Fits "999.9 MB". */
const TOTAL = 9;
/** Below this terminal width TOTAL is hidden so PROCESS and TARGET keep their room. */
export const TOTAL_MIN_TERMINAL = 100;
/** App padding (2) plus one spare column so the last cell never wraps. */
const MARGIN = 3;
const MIN_PROCESS = 12;
const MAX_PROCESS = 28;
const MIN_TARGET = 15;
const PROCESS_SHARE = 0.35;

/** PROCESS and TARGET split whatever width DIR, PROTO, PORT and RATE leave over. */
export function columnWidths(terminalWidth: number): ColumnWidths {
  const total = terminalWidth >= TOTAL_MIN_TERMINAL ? TOTAL : 0;
  const totalSpace = total > 0 ? total + GAP.length : 0;
  const fixed = DIR + PROTO + PORT + RATE + GAPS + MARGIN + totalSpace;
  const flexible = Math.max(MIN_PROCESS + MIN_TARGET, terminalWidth - fixed);
  const wanted = Math.round(flexible * PROCESS_SHARE);
  const process = Math.min(MAX_PROCESS, Math.max(MIN_PROCESS, wanted));
  return { dir: DIR, proto: PROTO, process, target: flexible - process, port: PORT, rate: RATE, total };
}
