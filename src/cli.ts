import { parseCliArgs, type CliOptions } from './cli-args.js';
import { filterSource } from './core/launch-filter.js';
import { runJsonMode } from './json-mode.js';
import { enterAlternateScreen } from './terminal-screen.js';
import { createNetworkSource } from './adapters/index.js';
import type { NetworkSource } from './types.js';
import { checkForUpdate } from './update-check.js';
import { formatUpdateMessage } from './core/version.js';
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

/** Adapters don't report network interfaces yet; fail loudly instead of ignoring the flag. */
function assertSupported(options: CliOptions): void {
  if (options.interface === undefined) return;
  throw new Error('--interface is not supported by the current adapters yet');
}

/** Prints the update hint on the normal screen, only if the check already finished. */
async function printUpdateNotice(check: ReturnType<typeof checkForUpdate>): Promise<void> {
  // Racing against an already-resolved promise avoids delaying exit for a slow network.
  const info = await Promise.race([check, Promise.resolve(null)]);
  if (info) console.log(formatUpdateMessage(info));
}

async function runUi(options: CliOptions, source: NetworkSource): Promise<void> {
  const restoreScreen = enterAlternateScreen();
  // 'exit' also fires after SIGINT/SIGTERM shutdown and process.exit(), so the
  // terminal is never left in the alternate screen with a hidden cursor.
  process.once('exit', restoreScreen);
  process.once('uncaughtException', (error) => {
    restoreScreen();
    source.stop();
    console.error(`anfragen: ${error.message}`);
    process.exit(1);
  });
  const updateCheck = checkForUpdate();
  const ui = startUi(source, options.refreshMs, options.alertMb * 1024 * 1024, updateCheck);
  stopOnSignal(ui, source);
  await ui.waitUntilExit();
  source.stop();
  restoreScreen();
  await printUpdateNotice(updateCheck);
}

async function main(): Promise<void> {
  const options = parseCliArgs(process.argv.slice(2));
  assertSupported(options);
  const source = filterSource(createNetworkSource(), options);
  if (options.json) await runJsonMode(source);
  else await runUi(options, source);
}

main().catch((error: unknown) => {
  // Ensure the message lands on the normal screen, not the alternate one.
  process.emit('exit', 1);
  const message = error instanceof Error ? error.message : String(error);
  console.error(`anfragen: ${message}`);
  process.exitCode = 1;
});
