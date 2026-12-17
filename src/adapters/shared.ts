import { deriveDirection } from '../core/direction.js';
import type { Connection } from '../types.js';

/**
 * One cumulative-counter reading of a single connection. Both nettop (macOS)
 * and ss (Linux) report totals since the connection opened, not rates.
 */
export interface RawConnection {
  /** Stable key across samples: pid + protocol + local<->remote. */
  id: string;
  protocol: Connection['protocol'];
  process: string;
  pid: number;
  remoteIp: string;
  remotePort: number;
  bytesIn: number;
  bytesOut: number;
}

/** Counters of the previous sample, keyed by RawConnection.id. */
export type CounterSnapshot = Map<string, RawConnection>;

/** Bytes per second for one counter. Counter resets (negative delta) count as 0. */
export function ratePerSecond(previous: number, current: number, elapsedSec: number): number {
  if (elapsedSec <= 0) return 0;
  const delta = current - previous;
  return delta > 0 ? delta / elapsedSec : 0;
}

/**
 * Shortest interval a rate is computed over. After a stall the OS tool can
 * deliver two samples back to back; dividing by the tiny gap would fake a spike.
 */
export const MIN_ELAPSED_SEC = 0.5;

/**
 * Turns two cumulative samples into connection rates. Connections that are
 * new in this sample are reported with 0 rate: their first counter value
 * covers an unknown time span, so it can't be turned into a rate.
 */
export function computeConnections(
  previous: CounterSnapshot,
  current: readonly RawConnection[],
  elapsedSec: number,
): Connection[] {
  const elapsed = Math.max(elapsedSec, MIN_ELAPSED_SEC);
  return current.map((raw) => {
    const before = previous.get(raw.id);
    const bytesInPerSec = before ? ratePerSecond(before.bytesIn, raw.bytesIn, elapsed) : 0;
    const bytesOutPerSec = before ? ratePerSecond(before.bytesOut, raw.bytesOut, elapsed) : 0;
    return {
      id: raw.id,
      protocol: raw.protocol,
      process: raw.process,
      pid: raw.pid,
      remoteHost: raw.remoteIp,
      remoteIp: raw.remoteIp,
      port: raw.remotePort,
      bytesInPerSec,
      bytesOutPerSec,
      direction: deriveDirection(bytesInPerSec, bytesOutPerSec),
    };
  });
}

/** Indexes a parsed sample by id for the next delta calculation. */
export function toSnapshot(sample: readonly RawConnection[]): CounterSnapshot {
  return new Map(sample.map((raw) => [raw.id, raw]));
}
