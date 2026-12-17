import type { GroupedConnection } from '../../core/group.js';
import { DETAIL_LINES, SEARCH_LINES } from '../layout.js';
import type { UiState } from './state.js';

/** Which optional lines are on screen, and how many rows they take from the table. */
export interface ScreenParts {
  showSearch: boolean;
  showDetail: boolean;
  extraLines: number;
}

/** Optional lines (error, search bar, detail drawer) that shrink the table. */
export function describeScreen(
  state: UiState,
  hasError: boolean,
  selected: GroupedConnection | undefined,
): ScreenParts {
  const showSearch = state.searching || state.query !== '';
  const showDetail = state.detailOpen && selected !== undefined;
  const extraLines =
    (hasError ? 1 : 0) + (showSearch ? SEARCH_LINES : 0) + (showDetail ? DETAIL_LINES : 0);
  return { showSearch, showDetail, extraLines };
}
