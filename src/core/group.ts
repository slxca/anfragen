import { deriveDirection } from './direction.js';
import type { TotalledConnection } from './session-totals.js';

export type GroupMode = 'connection' | 'process' | 'target';

/** One display line: one or more connections merged by the chosen mode. */
export interface GroupedConnection extends TotalledConnection {
  /** Stable identity of the group, usable as a React key. */
  key: string;
  /** How many connections were merged (the "×N"). */
  count: number;
}

/**
 * Group identity. 'connection' mode merges sockets that look identical on
 * screen (same protocol/process/host/port); otherwise a process with many
 * sockets to one peer shows up as indistinguishable duplicate lines.
 */
export function groupKeyOf(c: TotalledConnection, mode: GroupMode): string {
  if (mode === 'connection') return `${c.protocol}|${c.process}|${c.remoteHost}|${c.port}`;
  if (mode === 'process') return c.process;
  return c.remoteHost;
}

function merge(group: GroupedConnection, c: TotalledConnection): GroupedConnection {
  const bytesInPerSec = group.bytesInPerSec + c.bytesInPerSec;
  const bytesOutPerSec = group.bytesOutPerSec + c.bytesOutPerSec;
  return {
    ...group,
    count: group.count + 1,
    bytesInPerSec,
    bytesOutPerSec,
    totalIn: group.totalIn + c.totalIn,
    totalOut: group.totalOut + c.totalOut,
    direction: deriveDirection(bytesInPerSec, bytesOutPerSec),
  };
}

/**
 * Aggregates connections by peer (protocol/process/host/port), process or target host. Descriptive fields
 * (protocol, port, …) come from the first connection of each group; first-seen
 * order is kept. Rates and totals are summed.
 */
export function groupConnections(
  connections: readonly TotalledConnection[],
  mode: GroupMode,
): GroupedConnection[] {
  const groups = new Map<string, GroupedConnection>();
  for (const c of connections) {
    const key = groupKeyOf(c, mode);
    const existing = groups.get(key);
    groups.set(key, existing ? merge(existing, c) : { ...c, key, count: 1 });
  }
  return [...groups.values()];
}
