import { render } from 'ink';
import type { NetworkSource } from '../types.js';
import { App } from './App.js';

export interface UiHandle {
  /** Resolves once the UI has exited (q pressed or unmounted). */
  waitUntilExit(): Promise<unknown>;
  unmount(): void;
}

/** Mounts the Ink UI; keeps JSX out of cli.ts. */
export function startUi(source: NetworkSource): UiHandle {
  return render(<App source={source} />);
}
