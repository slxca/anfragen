import { formatBytes, formatDuration } from '../../core/format.js';
import { groupKeyOf, type GroupMode, type GroupedConnection } from '../../core/group.js';
import type { Connection } from '../../types.js';
import type { SessionTotals } from '../../core/session-totals.js';

/** The two lines of the detail drawer. */
export interface DetailLines {
  identity: string;
  usage: string;
}

/** Earliest first-seen time among the raw connections that make up the group. */
export function activeSince(
  connections: readonly Connection[],
  group: GroupedConnection,
  mode: GroupMode,
  totals: SessionTotals,
): number | undefined {
  const times = connections
    .filter((c) => groupKeyOf({ ...c, totalIn: 0, totalOut: 0 }, mode) === group.key)
    .map((c) => totals.firstSeen.get(c.id))
    .filter((t): t is number => t !== undefined);
  return times.length === 0 ? undefined : Math.min(...times);
}

/**
 * Raw (never shortened) host and IP. A merged row can't show one PID or IP,
 * so it shows the first connection's values plus the count.
 */
export function describeDetail(
  group: GroupedConnection,
  since: number | undefined,
  nowMs: number,
): DetailLines {
  const merged = group.count > 1 ? ` (+${group.count - 1} more)` : '';
  const active = since === undefined ? '–' : formatDuration(nowMs - since);
  return {
    identity: `${group.remoteHost} · ${group.remoteIp}:${group.port} ${group.protocol}${merged}`,
    usage: `${group.process} pid ${group.pid} · ↓ ${formatBytes(group.totalIn)} ↑ ${formatBytes(group.totalOut)} · active ${active}`,
  };
}

/** Drawer content for the selected row, or undefined while the drawer is closed. */
export function detailFor(
  open: boolean,
  selected: GroupedConnection | undefined,
  connections: readonly Connection[],
  mode: GroupMode,
  totals: SessionTotals,
): DetailLines | undefined {
  if (!open || !selected) return undefined;
  return describeDetail(selected, activeSince(connections, selected, mode, totals), Date.now());
}
