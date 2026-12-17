import { createNetworkSource } from './adapters/index.js';
import type { NetworkSource } from './types.js';
import { startUi, type UiHandle } from './ui/index.js';

/**
 * Ctrl+C is handled by Ink while the terminal is in raw mode; these handlers
 * cover signals sent from outside (kill, closing the terminal tab).
 */
function stopOnSignal(ui: UiHandle, source: NetworkSource): void {
  const shutdown = (): void => {
    ui.unmount(); // runs the effect cleanup, which stops the source
    source.stop(); // idempotent safety net so no child process survives
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

async function main(): Promise<void> {
  const source = createNetworkSource();
  const ui = startUi(source);
  stopOnSignal(ui, source);
  await ui.waitUntilExit();
  source.stop();
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`anfragen: ${message}`);
  process.exitCode = 1;
});
