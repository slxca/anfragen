import type { Connection } from '../types.js';

/** Cumulative bytes moved since the session started. */
export interface ByteTotals {
  totalIn: number;
  totalOut: number;
}

/** Immutable snapshot; every update returns a new object. */
export interface SessionTotals {
  readonly byConnection: ReadonlyMap<string, ByteTotals>;
  readonly byProcess: ReadonlyMap<string, ByteTotals>;
  /** Epoch ms at which each connection id first appeared. */
  readonly firstSeen: ReadonlyMap<string, number>;
}

/** A connection together with what it moved during this session. */
export type TotalledConnection = Connection & ByteTotals;

const ZERO: ByteTotals = { totalIn: 0, totalOut: 0 };

/** Fresh, empty totals; also the reset helper. */
export function emptyTotals(): SessionTotals {
  return { byConnection: new Map(), byProcess: new Map(), firstSeen: new Map() };
}

function add(map: Map<string, ByteTotals>, key: string, bytesIn: number, bytesOut: number): void {
  const before = map.get(key) ?? ZERO;
  map.set(key, { totalIn: before.totalIn + bytesIn, totalOut: before.totalOut + bytesOut });
}

/**
 * Adds one adapter tick: rate × elapsed time approximates the bytes moved.
 * Per-process totals are accumulated separately (not summed from connections)
 * so they survive connections that have already closed.
 */
export function addSample(
  totals: SessionTotals,
  connections: readonly Connection[],
  elapsedSec: number,
  nowMs: number = Date.now(),
): SessionTotals {
  const seconds = Math.max(0, elapsedSec);
  const byConnection = new Map(totals.byConnection);
  const byProcess = new Map(totals.byProcess);
  const firstSeen = new Map(totals.firstSeen);
  for (const c of connections) {
    if (!firstSeen.has(c.id)) firstSeen.set(c.id, nowMs);
    const bytesIn = c.bytesInPerSec * seconds;
    const bytesOut = c.bytesOutPerSec * seconds;
    add(byConnection, c.id, bytesIn, bytesOut);
    add(byProcess, c.process, bytesIn, bytesOut);
  }
  return { byConnection, byProcess, firstSeen };
}

/** Attaches each connection's session totals (zero when not seen yet). */
export function withTotals(
  connections: readonly Connection[],
  totals: SessionTotals,
): TotalledConnection[] {
  return connections.map((c) => ({ ...c, ...(totals.byConnection.get(c.id) ?? ZERO) }));
}
