import { createDnsCache } from './core/dns-cache.js';
import { buildSnapshot, toExportRows } from './core/export.js';
import { addSample, emptyTotals } from './core/session-totals.js';
import type { NetworkSource } from './types.js';

/** A stalled loop must not credit minutes of traffic to one sample. */
const MAX_ELAPSED_SEC = 5;

/**
 * Headless mode: one compact JSON object per adapter tick on `out` (NDJSON).
 * No alternate screen, no Ink. Resolves after SIGINT/SIGTERM once the source is stopped.
 */
export function runJsonMode(
  source: NetworkSource,
  out: NodeJS.WritableStream = process.stdout,
  err: NodeJS.WritableStream = process.stderr,
): Promise<void> {
  return new Promise((resolve) => {
    const dns = createDnsCache({ onResolved: () => undefined });
    let totals = emptyTotals();
    let lastAt = Date.now();
    const stop = (): void => {
      source.stop();
      resolve();
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    source.start(
      (data) => {
        const now = Date.now();
        totals = addSample(totals, data, Math.min(MAX_ELAPSED_SEC, (now - lastAt) / 1000), now);
        lastAt = now;
        const named = data.map((c) => ({ ...c, remoteHost: dns.lookup(c.remoteIp) }));
        out.write(JSON.stringify(buildSnapshot(toExportRows(named, totals), new Date(now))) + '\n');
      },
      (error) => err.write(`anfragen: ${error.message}\n`),
    );
  });
}
