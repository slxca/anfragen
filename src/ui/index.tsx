import { render } from 'ink';
import type { UpdateInfo } from '../core/version.js';
import type { NetworkSource } from '../types.js';
import { App } from './App.js';

export interface UiHandle {
  /** Resolves once the UI has exited (q pressed or unmounted). */
  waitUntilExit(): Promise<unknown>;
  unmount(): void;
  clear(): void;
}

/** Mounts the Ink UI; keeps JSX out of cli.ts. */
export function startUi(
  source: NetworkSource,
  refreshMs: number,
  alertBytesPerSec: number,
  updateCheck: Promise<UpdateInfo | null>,
): UiHandle {
  // `ui` is assigned before any redraw can fire (it only runs on key/resize events).
  const redraw = () => ui.clear();
  const ui = render(<App source={source} refreshMs={refreshMs}
      alertBytesPerSec={alertBytesPerSec}
      redraw={redraw}
      updateCheck={updateCheck}
    />);
  return ui;
}
