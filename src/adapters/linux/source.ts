import { execFile } from 'node:child_process';
import type { Connection, NetworkSource } from '../../types.js';
import { computeConnections, toSnapshot, type CounterSnapshot } from '../shared.js';
import { parseSsOutput } from './parser.js';

/**
 * -t/-u: TCP+UDP, -n: numeric (no DNS), -p: owning process, -i: TCP byte
 * counters (needed for throughput). Works without root for own processes.
 */
const SS_ARGS = ['-tunpi'];
const POLL_INTERVAL_MS = 1000;
const MAX_OUTPUT_BYTES = 32 * 1024 * 1024;

/** NetworkSource that polls `ss` once per second; needs neither root nor pcap. */
export class LinuxNetworkSource implements NetworkSource {
  private timer: NodeJS.Timeout | null = null;
  private previous: CounterSnapshot = new Map();
  private previousTime = 0;
  private polling = false;

  start(onData: (connections: Connection[]) => void, onError: (error: Error) => void): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.poll(onData, onError), POLL_INTERVAL_MS);
    this.poll(onData, onError);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.previous = new Map();
  }

  /** Skips a tick while the previous `ss` is still running, so calls never pile up. */
  private poll(onData: (connections: Connection[]) => void, onError: (error: Error) => void): void {
    if (this.polling) return;
    this.polling = true;
    execFile('ss', SS_ARGS, { maxBuffer: MAX_OUTPUT_BYTES }, (error, stdout) => {
      this.polling = false;
      if (!this.timer) return; // stopped while ss was running
      if (error) {
        this.stop();
        onError(toFriendlyError(error));
        return;
      }
      this.publish(stdout, onData);
    });
  }

  private publish(stdout: string, onData: (connections: Connection[]) => void): void {
    const now = Date.now();
    const sample = parseSsOutput(stdout);
    const elapsedSec = (now - this.previousTime) / 1000;
    onData(computeConnections(this.previous, sample, elapsedSec));
    this.previous = toSnapshot(sample);
    this.previousTime = now;
  }
}

function toFriendlyError(error: { code?: string | number | null; message: string }): Error {
  if (error.code === 'ENOENT') {
    return new Error('Could not find `ss`. Install iproute2 (e.g. `apt install iproute2`).');
  }
  return new Error(`Could not run ss: ${error.message}`);
}
