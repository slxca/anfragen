import { moveSelection } from './selection.js';
import { keyToCommand, type KeyCommand, type UiAction, type UiState } from './state.js';

/** The subset of Ink's `Key` that routing needs. */
export interface KeyInfo {
  escape: boolean;
  return: boolean;
  upArrow: boolean;
  downArrow: boolean;
  backspace: boolean;
  delete: boolean;
  ctrl: boolean;
  meta: boolean;
}

/** Terminals disagree: macOS sends Backspace as `delete`. */
function isBackspace(key: KeyInfo): boolean {
  return key.backspace || key.delete;
}

function isPrintable(input: string, key: KeyInfo): boolean {
  return input.length > 0 && !key.ctrl && !key.meta && !key.escape && !key.return;
}

/** While searching, every key edits the query; no command letter may fire. */
function routeSearchKey(input: string, key: KeyInfo): UiAction | undefined {
  if (key.escape) return { type: 'searchCancel' };
  if (key.return) return { type: 'searchCommit' };
  if (isBackspace(key)) return { type: 'searchBackspace' };
  if (isPrintable(input, key)) return { type: 'searchInput', text: input };
  return undefined;
}

function routeEscape(state: UiState): KeyCommand | undefined {
  if (state.detailOpen) return { type: 'closeDetail' };
  return state.query === '' ? undefined : { type: 'searchCancel' };
}

function routeArrow(state: UiState, key: KeyInfo, rowKeys: readonly string[]): KeyCommand {
  const delta = key.upArrow ? -1 : 1;
  return { type: 'select', key: moveSelection(rowKeys, state.selectedKey, delta) };
}

function routeCharacter(input: string, key: KeyInfo): KeyCommand | undefined {
  return key.ctrl || key.meta ? undefined : keyToCommand(input);
}

function routeNormalKey(
  state: UiState,
  input: string,
  key: KeyInfo,
  rowKeys: readonly string[],
): KeyCommand | undefined {
  if (key.upArrow || key.downArrow) return routeArrow(state, key, rowKeys);
  if (key.return) return { type: 'toggleDetail' };
  if (key.escape) return routeEscape(state);
  return routeCharacter(input, key);
}

/**
 * Pure key routing: what a keypress means depends on whether the user is
 * typing a search. `rowKeys` are the visible rows in display order.
 */
export function routeKey(
  state: UiState,
  input: string,
  key: KeyInfo,
  rowKeys: readonly string[],
): KeyCommand | undefined {
  return state.searching ? routeSearchKey(input, key) : routeNormalKey(state, input, key, rowKeys);
}

/** Actions that only edit text or move the highlight: wiping the screen would just flicker. */
const QUIET_ACTIONS: ReadonlySet<string> = new Set([
  'searchInput',
  'searchBackspace',
  'select',
  'togglePause',
  'cycleScale',
  'toggleSmartDomain',
  'export',
]);

/** True when the command can change the layout, so the viewport should be wiped first. */
export function shouldWipe(command: KeyCommand): boolean {
  return !QUIET_ACTIONS.has(command.type);
}
