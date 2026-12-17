import { describe, expect, it } from 'vitest';
import { routeKey, shouldWipe, type KeyInfo } from '../../../src/ui/model/keys.js';
import { initialUiState, uiReducer, type UiState } from '../../../src/ui/model/state.js';

const NONE: KeyInfo = {
  escape: false, return: false, upArrow: false, downArrow: false,
  backspace: false, delete: false, ctrl: false, meta: false,
};
const keys = ['a', 'b'];
const searching: UiState = { ...initialUiState, searching: true, query: 'ab' };

describe('routeKey while searching', () => {
  it('treats command letters as text', () => {
    expect(routeKey(searching, 'q', NONE, keys)).toEqual({ type: 'searchInput', text: 'q' });
    expect(routeKey(searching, 's', NONE, keys)).toEqual({ type: 'searchInput', text: 's' });
    expect(routeKey(searching, 'e', NONE, keys)).toEqual({ type: 'searchInput', text: 'e' });
  });
  it('handles backspace on both terminal flavours', () => {
    expect(routeKey(searching, '', { ...NONE, backspace: true }, keys)).toEqual({ type: 'searchBackspace' });
    expect(routeKey(searching, '', { ...NONE, delete: true }, keys)).toEqual({ type: 'searchBackspace' });
  });
  it('commits on Enter and cancels on Esc', () => {
    expect(routeKey(searching, '', { ...NONE, return: true }, keys)).toEqual({ type: 'searchCommit' });
    expect(routeKey(searching, '', { ...NONE, escape: true }, keys)).toEqual({ type: 'searchCancel' });
  });
  it('ignores control combinations and arrows', () => {
    expect(routeKey(searching, 'c', { ...NONE, ctrl: true }, keys)).toBeUndefined();
    expect(routeKey(searching, '', { ...NONE, upArrow: true }, keys)).toBeUndefined();
  });
});

describe('routeKey in normal mode', () => {
  it('maps command letters, including the new ones', () => {
    expect(routeKey(initialUiState, 'q', NONE, keys)).toEqual({ type: 'quit' });
    expect(routeKey(initialUiState, 'g', NONE, keys)).toEqual({ type: 'cycleGroup' });
    expect(routeKey(initialUiState, 'o', NONE, keys)).toEqual({ type: 'cycleSort' });
    expect(routeKey(initialUiState, 'd', NONE, keys)).toEqual({ type: 'toggleSmartDomain' });
    expect(routeKey(initialUiState, '/', NONE, keys)).toEqual({ type: 'searchStart' });
    expect(routeKey(initialUiState, 'e', NONE, keys)).toEqual({ type: 'export' });
  });
  it('moves the selection with the arrow keys', () => {
    expect(routeKey(initialUiState, '', { ...NONE, downArrow: true }, keys)).toEqual({ type: 'select', key: 'a' });
    const onA = { ...initialUiState, selectedKey: 'a' };
    expect(routeKey(onA, '', { ...NONE, downArrow: true }, keys)).toEqual({ type: 'select', key: 'b' });
    expect(routeKey(onA, '', { ...NONE, upArrow: true }, keys)).toEqual({ type: 'select', key: 'a' });
  });
  it('toggles the drawer with Enter', () => {
    expect(routeKey(initialUiState, '', { ...NONE, return: true }, keys)).toEqual({ type: 'toggleDetail' });
  });
  it('Esc closes the drawer first, then clears a committed query', () => {
    const open = { ...initialUiState, detailOpen: true, query: 'x' };
    expect(routeKey(open, '', { ...NONE, escape: true }, keys)).toEqual({ type: 'closeDetail' });
    expect(routeKey({ ...open, detailOpen: false }, '', { ...NONE, escape: true }, keys)).toEqual({ type: 'searchCancel' });
    expect(routeKey(initialUiState, '', { ...NONE, escape: true }, keys)).toBeUndefined();
  });
});

describe('search and selection reducer', () => {
  it('types, edits, commits and cancels a query', () => {
    let s = uiReducer(initialUiState, { type: 'searchStart' });
    s = uiReducer(s, { type: 'searchInput', text: 'a' });
    s = uiReducer(s, { type: 'searchInput', text: 'b' });
    s = uiReducer(s, { type: 'searchBackspace' });
    expect(s).toMatchObject({ searching: true, query: 'a' });
    s = uiReducer(s, { type: 'searchCommit' });
    expect(s).toMatchObject({ searching: false, query: 'a' });
    s = uiReducer(s, { type: 'searchCancel' });
    expect(s).toMatchObject({ searching: false, query: '' });
  });
  it('cycles group and sort modes and resets selection when grouping changes', () => {
    let s: UiState = { ...initialUiState, selectedKey: 'k', detailOpen: true };
    s = uiReducer(s, { type: 'cycleGroup' });
    expect(s).toMatchObject({ groupMode: 'process', selectedKey: null, detailOpen: false });
    const sorts = [s.sortBy];
    for (let i = 0; i < 5; i++) {
      s = uiReducer(s, { type: 'cycleSort' });
      sorts.push(s.sortBy);
    }
    expect(sorts).toEqual(['rate', 'total', 'process', 'target', 'port', 'rate']);
  });
  it('toggles smart domain and drawer', () => {
    expect(uiReducer(initialUiState, { type: 'toggleSmartDomain' }).smartDomain).toBe(false);
    expect(uiReducer(initialUiState, { type: 'toggleDetail' }).detailOpen).toBe(true);
  });
  it('wipes only for layout-changing commands', () => {
    expect(shouldWipe({ type: 'searchInput', text: 'a' })).toBe(false);
    expect(shouldWipe({ type: 'select', key: 'a' })).toBe(false);
    expect(shouldWipe({ type: 'export' })).toBe(false);
    expect(shouldWipe({ type: 'toggleDetail' })).toBe(true);
    expect(shouldWipe({ type: 'cycleSort' })).toBe(true);
  });
});
