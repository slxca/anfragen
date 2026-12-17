import { useMemo } from 'react';
import { applyFilter } from '../../core/filter.js';
import { groupConnections, type GroupedConnection } from '../../core/group.js';
import { withTotals, type SessionTotals } from '../../core/session-totals.js';
import { sortConnections } from '../../core/sort.js';
import type { Connection } from '../../types.js';
import { toRow } from '../model/rows.js';
import type { Row } from '../model/group.js';
import { toFilter, type UiState } from '../model/state.js';

export interface ViewModel {
  /** Connections that pass the filters (search included); the graph totals come from these. */
  visible: Connection[];
  /** Grouped and sorted, in display order. */
  groups: GroupedConnection[];
  rows: Row[];
}

/** Filter → add session totals → group → sort → display rows. */
export function useViewModel(
  connections: readonly Connection[],
  totals: SessionTotals,
  state: UiState,
): ViewModel {
  const { protocol, direction, hideLocalhost, query, groupMode, sortBy, smartDomain } = state;
  return useMemo(() => {
    const visible = applyFilter(connections, toFilter(state));
    const grouped = groupConnections(withTotals(visible, totals), groupMode);
    const groups = sortConnections(grouped, sortBy);
    return { visible, groups, rows: groups.map((g) => toRow(g, smartDomain)) };
    // `state` is only read through the fields listed here.
  }, [connections, totals, protocol, direction, hideLocalhost, query, groupMode, sortBy, smartDomain]);
}
