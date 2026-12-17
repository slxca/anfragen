import { columnWidths, type ColumnWidths } from './components/columns.js';

/** App `paddingX` on both sides. */
export const SIDE_PADDING = 2;
/** Last column stays free: writing into it makes some terminals auto-wrap. */
export const WRAP_GUARD = 1;
const MIN_GRAPH_WIDTH = 10;

/** Fixed graph columns: "↓ IN  " label (its last space is the gap), sparkline, 1 gap, right-aligned rate. */
export const GRAPH_LABEL_WIDTH = 6;
export const GRAPH_GAP = 1;
export const GRAPH_RATE_WIDTH = 11;

/** Screen lines used around the table rows. */
export const HEADER_LINES = 3; // title, totals, blank line
export const GRAPH_LINES = 4; // two sparkline rows + peak line + blank line
export const TABLE_HEADER_LINES = 1;
export const MORE_LINE = 1;
export const FOOTER_LINES = 3; // blank line + up to two lines of hints
/** Optional lines, passed as `extraLines` when visible. */
export const SEARCH_LINES = 1;
export const DETAIL_LINES = 2;

/** Sparkline cells that fit between label and rate without wrapping. */
export function getGraphWidth(columns: number): number {
  const fixed = SIDE_PADDING + WRAP_GUARD + GRAPH_LABEL_WIDTH + GRAPH_GAP + GRAPH_RATE_WIDTH;
  return Math.max(MIN_GRAPH_WIDTH, columns - fixed);
}

/** Column widths for the table; wide enough only for what `columns` allows. */
export function calculateTableWidths(columns: number): ColumnWidths {
  return columnWidths(columns);
}

/** Rows the table may show; the extra 1 keeps the last line from being clipped. */
export function getMaxTableRows(rows: number, extraLines = 0): number {
  const used = HEADER_LINES + GRAPH_LINES + TABLE_HEADER_LINES + MORE_LINE + FOOTER_LINES + extraLines;
  return Math.max(1, rows - used - 1);
}
