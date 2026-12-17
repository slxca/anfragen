import { describe, expect, it } from 'vitest';
import type { GroupedConnection } from '../../../src/core/group.js';
import { DETAIL_LINES, SEARCH_LINES } from '../../../src/ui/layout.js';
import { describeScreen } from '../../../src/ui/model/screen.js';
import { initialUiState } from '../../../src/ui/model/state.js';

const selected = { key: 'k' } as GroupedConnection;

describe('describeScreen', () => {
  it('takes no extra lines by default', () => {
    expect(describeScreen(initialUiState, false, undefined)).toEqual({
      showSearch: false, showDetail: false, extraLines: 0,
    });
  });
  it('counts the error line, the search bar (typing or kept query) and the drawer', () => {
    const state = { ...initialUiState, query: 'x', detailOpen: true };
    expect(describeScreen(state, true, selected).extraLines).toBe(1 + SEARCH_LINES + DETAIL_LINES);
    expect(describeScreen({ ...initialUiState, searching: true }, false, undefined).showSearch).toBe(true);
  });
  it('hides the drawer when nothing is selected', () => {
    const state = { ...initialUiState, detailOpen: true };
    expect(describeScreen(state, false, undefined).showDetail).toBe(false);
  });
});
