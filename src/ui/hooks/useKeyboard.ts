import { useInput, useApp } from 'ink';
import { routeKey, shouldWipe } from '../model/keys.js';
import type { UiAction, UiState } from '../model/state.js';

/**
 * Routes keypresses through the pure `routeKey`. `beforeLayoutChange` runs
 * first for commands that may change the layout, so stale lines get wiped.
 */
export function useKeyboard(
  state: UiState,
  rowKeys: readonly string[],
  dispatch: (action: UiAction) => void,
  beforeLayoutChange: () => void,
  onExport: () => void,
): void {
  const { exit } = useApp();
  useInput((input, key) => {
    const command = routeKey(state, input, key, rowKeys);
    if (!command) return;
    if (command.type === 'quit') return exit();
    if (command.type === 'export') return onExport();
    if (shouldWipe(command)) beforeLayoutChange();
    dispatch(command);
  });
}
