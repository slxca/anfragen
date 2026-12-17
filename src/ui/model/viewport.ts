/** Result of fitting a list into the rows the terminal has left. */
export interface RowWindow<T> {
  shown: T[];
  hidden: number;
}

/** A visible slice of a list that always contains the selected item. */
export interface SelectionWindow<T> extends RowWindow<T> {
  start: number;
}

/**
 * Shows at most `maxRows` items (at least one) and scrolls so `selectedIndex` stays on screen
 * (-1 means no selection: show from the top).
 */
export function windowAround<T>(
  items: readonly T[],
  maxRows: number,
  selectedIndex: number,
): SelectionWindow<T> {
  const limit = Math.max(1, Math.floor(maxRows));
  const lastStart = Math.max(0, items.length - limit);
  const start = selectedIndex < limit ? 0 : Math.min(lastStart, selectedIndex - limit + 1);
  const shown = items.slice(start, start + limit);
  return { shown, start, hidden: items.length - shown.length };
}
