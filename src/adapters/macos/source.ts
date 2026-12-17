import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import type { Connection, NetworkSource } from '../../types.js';
import { isHeaderLine, parseSample } from './parser.js';
import { computeConnections, toSnapshot, type CounterSnapshot } from '../shared.js';

/**
 * Per-connection (no -P, which would collapse ports), numeric (-n, no DNS
 * lookups), continuous (-L 0), one sample per second. Needs no sudo.
 */
const NETTOP_ARGS = ['-n', '-L', '0', '-s', '1', '-J', 'bytes_in,bytes_out'];

/**
 * nettop block-buffers (~64KB) when stdout is a pipe, which delays the first
 * sample by 10+ seconds. Running it under `script` gives it a pty, so it
 * flushes line by line. stdin must stay /dev/null: `script` rejects sockets.
 */
const PTY_WRAPPER = ['-q', '/dev/null', 'nettop', ...NETTOP_ARGS];

/** `script` echoes a literal "^D" plus backspaces before the real output. */
function stripPtyPreamble(line: string): string {
  if (!line.startsWith('^D')) return line;
  let end = 2;
  while (line[end] === '\b') end++;
  return line.slice(end);
}

/** NetworkSource backed by the macOS `nettop` tool. */
export class MacosNetworkSource implements NetworkSource {
  private child: ChildProcess | null = null;
  private previous: CounterSnapshot | null = null;
  private previousTime = 0;
  private pending: string[] = [];

  start(onData: (connections: Connection[]) => void, onError: (error: Error) => void): void {
    if (this.child) return;
    if (process.platform !== 'darwin') {
      onError(new Error('The macOS adapter only works on macOS (darwin).'));
      return;
    }
    const child = spawn('script', PTY_WRAPPER, { stdio: ['ignore', 'pipe', 'pipe'] });
    this.child = child;
    this.watchProcess(child, onError);
    if (!child.stdout) return;
    createInterface({ input: child.stdout }).on('line', (line) => {
      this.handleLine(line, onData);
    });
  }

  stop(): void {
    if (this.child) killWithChildren(this.child);
    this.child = null;
    this.previous = null;
    this.pending = [];
  }

  private watchProcess(child: ChildProcess, onError: (error: Error) => void): void {
    child.on('error', (error: NodeJS.ErrnoException) => {
      const reason =
        error.code === 'ENOENT'
          ? 'Could not find `script`/`nettop`. Both ship with macOS in /usr/bin.'
          : `Could not start nettop: ${error.message}`;
      onError(new Error(reason));
    });
    child.on('exit', (code, signal) => {
      if (this.child !== child) return; // stopped on purpose
      onError(new Error(`nettop exited unexpectedly (code ${code}, signal ${signal}).`));
    });
  }

  /** A header line marks the end of the previous sample, so flush then. */
  private handleLine(rawLine: string, onData: (connections: Connection[]) => void): void {
    const line = stripPtyPreamble(rawLine);
    if (isHeaderLine(line)) {
      this.flushSample(onData);
      return;
    }
    this.pending.push(line);
  }

  private flushSample(onData: (connections: Connection[]) => void): void {
    const lines = this.pending;
    this.pending = [];
    if (lines.length === 0) return;

    const now = Date.now();
    const sample = parseSample(lines);
    if (this.previous) {
      const elapsedSec = (now - this.previousTime) / 1000;
      onData(computeConnections(this.previous, sample, elapsedSec));
    }
    this.previous = toSnapshot(sample);
    this.previousTime = now;
  }
}

/**
 * `script` does not forward SIGTERM, so killing it alone would orphan nettop.
 * Sync on purpose: stop() runs during shutdown, right before process exit.
 */
function killWithChildren(child: ChildProcess): void {
  if (child.pid !== undefined) {
    try {
      execFileSync('pkill', ['-TERM', '-P', String(child.pid)], { stdio: 'ignore' });
    } catch {
      // pkill exits 1 when there is nothing left to kill; that is fine.
    }
  }
  child.kill();
}
