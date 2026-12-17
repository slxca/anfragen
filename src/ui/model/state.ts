import type { NetworkFilter } from '../../types.js';

export type ProtocolChoice = 'all' | 'TCP' | 'UDP';
export type DirectionChoice = NonNullable<NetworkFilter['direction']>;

/** Everything the user can change with the keyboard. */
export interface UiState {
  paused: boolean;
  hideLocalhost: boolean;
  protocol: ProtocolChoice;
  direction: DirectionChoice;
}

export type UiAction =
  | { type: 'togglePause' }
  | { type: 'toggleLocalhost' }
  | { type: 'cycleProtocol' }
  | { type: 'cycleDirection' };

export type KeyCommand = UiAction | { type: 'quit' };

export const initialUiState: UiState = {
  paused: false,
  hideLocalhost: true,
  protocol: 'all',
  direction: 'all',
};

const PROTOCOL_ORDER: readonly ProtocolChoice[] = ['all', 'TCP', 'UDP'];
const DIRECTION_ORDER: readonly DirectionChoice[] = ['all', 'in', 'out'];

function next<T>(order: readonly T[], current: T): T {
  const nextIndex = (order.indexOf(current) + 1) % order.length;
  return order[nextIndex] ?? current;
}

/** Pure reducer: one keypress action in, new state out. */
export function uiReducer(state: UiState, action: UiAction): UiState {
  switch (action.type) {
    case 'togglePause':
      return { ...state, paused: !state.paused };
    case 'toggleLocalhost':
      return { ...state, hideLocalhost: !state.hideLocalhost };
    case 'cycleProtocol':
      return { ...state, protocol: next(PROTOCOL_ORDER, state.protocol) };
    case 'cycleDirection':
      return { ...state, direction: next(DIRECTION_ORDER, state.direction) };
  }
}

/** Maps a typed character to a command; undefined for unbound keys. */
export function keyToCommand(input: string): KeyCommand | undefined {
  switch (input.toLowerCase()) {
    case 'q':
      return { type: 'quit' };
    case 'p':
      return { type: 'togglePause' };
    case 'l':
      return { type: 'toggleLocalhost' };
    case 't':
      return { type: 'cycleProtocol' };
    case 'i':
      return { type: 'cycleDirection' };
    default:
      return undefined;
  }
}

/** Translates UI state into the NetworkFilter understood by core/filter. */
export function toFilter(state: UiState): NetworkFilter {
  return {
    protocol: state.protocol === 'all' ? undefined : state.protocol,
    direction: state.direction,
    hideLocalhost: state.hideLocalhost,
    search: '',
  };
}
