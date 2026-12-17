import { useCallback, useReducer } from 'react';
import type { NetworkSource } from '../../types.js';
import { clearViewport } from '../../terminal-screen.js';
import { initialUiState, uiReducer, type UiState } from '../model/state.js';
import { useConnections, type ConnectionsFeed } from './useConnections.js';
import { useExport } from './useExport.js';
import { useKeyboard } from './useKeyboard.js';
import { useTerminalSize, type TerminalSize } from './useTerminalSize.js';
import { useViewModel, type ViewModel } from './useViewModel.js';

export interface AppController extends TerminalSize {
  state: UiState;
  feed: ConnectionsFeed;
  view: ViewModel;
  toast: string | undefined;
}

/** Wires state, data feed, view model, keyboard and export; the App only lays out. */
export function useAppController(source: NetworkSource, redraw: () => void): AppController {
  const wipeScreen = useCallback(() => {
    clearViewport();
    redraw();
  }, [redraw]);
  const size = useTerminalSize(wipeScreen);
  const [state, dispatch] = useReducer(uiReducer, initialUiState);
  const feed = useConnections(source, state.paused);
  const view = useViewModel(feed.connections, feed.totals, state);
  const { toast, exportNow } = useExport(view.visible, feed.totals);
  useKeyboard(state, view.rows.map((r) => r.key), dispatch, wipeScreen, exportNow);
  return { ...size, state, feed, view, toast };
}
