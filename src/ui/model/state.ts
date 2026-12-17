import type { NetworkFilter } from '../../types.js';
import type { GroupMode } from '../../core/group.js';
import type { SortBy } from '../../core/sort.js';
import type { ScaleMode } from '../sparkline.js';

export type ProtocolChoice = 'all' | 'TCP' | 'UDP';
export type DirectionChoice = NonNullable<NetworkFilter['direction']>;

/** Everything the user can change with the keyboard. */
export interface UiState {
  paused: boolean;
  hideLocalhost: boolean;
  protocol: ProtocolChoice;
  direction: DirectionChoice;
  scale: ScaleMode;
  groupMode: GroupMode;
  sortBy: SortBy;
  /** Shorten noisy cloud hostnames in the table. */
  smartDomain: boolean;
  /** True while keystrokes edit `query` instead of triggering commands. */
  searching: boolean;
  query: string;
  /** Group key of the highlighted row; a key survives re-sorting, an index would not. */
  selectedKey: string | null;
  detailOpen: boolean;
}

export type UiAction =
  | { type: 'togglePause' }
  | { type: 'toggleLocalhost' }
  | { type: 'cycleProtocol' }
  | { type: 'cycleDirection' }
  | { type: 'cycleScale' }
  | { type: 'cycleGroup' }
  | { type: 'cycleSort' }
  | { type: 'toggleSmartDomain' }
  | { type: 'searchStart' }
  | { type: 'searchInput'; text: string }
  | { type: 'searchBackspace' }
  | { type: 'searchCommit' }
  | { type: 'searchCancel' }
  | { type: 'select'; key: string | null }
  | { type: 'toggleDetail' }
  | { type: 'closeDetail' };

export type KeyCommand = UiAction | { type: 'quit' } | { type: 'export' };

export const initialUiState: UiState = {
  paused: false,
  hideLocalhost: true,
  protocol: 'all',
  direction: 'all',
  scale: 'log',
  groupMode: 'connection',
  sortBy: 'rate',
  smartDomain: true,
  searching: false,
  query: '',
  selectedKey: null,
  detailOpen: false,
};

const SCALE_ORDER: readonly ScaleMode[] = ['log', 'auto', 'fixed'];
const GROUP_ORDER: readonly GroupMode[] = ['connection', 'process', 'target'];
const SORT_ORDER: readonly SortBy[] = ['rate', 'total', 'process', 'target', 'port'];

const PROTOCOL_ORDER: readonly ProtocolChoice[] = ['all', 'TCP', 'UDP'];
const DIRECTION_ORDER: readonly DirectionChoice[] = ['all', 'in', 'out'];

function next<T>(order: readonly T[], current: T): T {
  const nextIndex = (order.indexOf(current) + 1) % order.length;
  return order[nextIndex] ?? current;
}

type Reducers = { [K in UiAction['type']]: (state: UiState, action: Extract<UiAction, { type: K }>) => UiState };

/** One small pure function per action; a lookup table keeps the reducer flat. */
const REDUCERS: Reducers = {
  togglePause: (s) => ({ ...s, paused: !s.paused }),
  toggleLocalhost: (s) => ({ ...s, hideLocalhost: !s.hideLocalhost }),
  cycleProtocol: (s) => ({ ...s, protocol: next(PROTOCOL_ORDER, s.protocol) }),
  cycleDirection: (s) => ({ ...s, direction: next(DIRECTION_ORDER, s.direction) }),
  cycleScale: (s) => ({ ...s, scale: next(SCALE_ORDER, s.scale) }),
  // Row keys differ per mode, so the old selection would point nowhere.
  cycleGroup: (s) => ({
    ...s,
    groupMode: next(GROUP_ORDER, s.groupMode),
    selectedKey: null,
    detailOpen: false,
  }),
  cycleSort: (s) => ({ ...s, sortBy: next(SORT_ORDER, s.sortBy) }),
  toggleSmartDomain: (s) => ({ ...s, smartDomain: !s.smartDomain }),
  searchStart: (s) => ({ ...s, searching: true }),
  searchInput: (s, a) => ({ ...s, query: s.query + a.text }),
  searchBackspace: (s) => ({ ...s, query: [...s.query].slice(0, -1).join('') }),
  searchCommit: (s) => ({ ...s, searching: false }),
  searchCancel: (s) => ({ ...s, searching: false, query: '' }),
  select: (s, a) => ({ ...s, selectedKey: a.key }),
  toggleDetail: (s) => ({ ...s, detailOpen: !s.detailOpen }),
  closeDetail: (s) => ({ ...s, detailOpen: false }),
};

/** Pure reducer: one keypress action in, new state out. */
export function uiReducer(state: UiState, action: UiAction): UiState {
  // TypeScript can't correlate the table entry with its action; the lookup is exhaustive by type.
  const reduce = REDUCERS[action.type] as (s: UiState, a: UiAction) => UiState;
  return reduce(state, action);
}

/** Typed characters that trigger a command (outside search mode). */
const CHAR_COMMANDS: ReadonlyMap<string, KeyCommand> = new Map<string, KeyCommand>([
  ['q', { type: 'quit' }],
  ['p', { type: 'togglePause' }],
  ['l', { type: 'toggleLocalhost' }],
  ['t', { type: 'cycleProtocol' }],
  ['i', { type: 'cycleDirection' }],
  ['s', { type: 'cycleScale' }],
  ['g', { type: 'cycleGroup' }],
  ['o', { type: 'cycleSort' }],
  ['d', { type: 'toggleSmartDomain' }],
  ['e', { type: 'export' }],
  ['/', { type: 'searchStart' }],
]);

/** Maps a typed character to a command; undefined for unbound keys. */
export function keyToCommand(input: string): KeyCommand | undefined {
  return CHAR_COMMANDS.get(input.toLowerCase());
}

/** Translates UI state into the NetworkFilter understood by core/filter. */
export function toFilter(state: UiState): NetworkFilter {
  return {
    protocol: state.protocol === 'all' ? undefined : state.protocol,
    direction: state.direction,
    hideLocalhost: state.hideLocalhost,
    search: state.query,
  };
}
