import type { Connection, NetworkSource } from '../types.js';

/** Filters given on the command line; they apply for the whole run. */
export interface LaunchFilter {
  port?: number;
  /** Case-insensitive substring of the process name. */
  process?: string;
}

/** True when no launch filter is set, so wrapping the source can be skipped. */
function isEmptyLaunchFilter(filter: LaunchFilter): boolean {
  return filter.port === undefined && filter.process === undefined;
}

function matches(connection: Connection, filter: LaunchFilter): boolean {
  if (filter.port !== undefined && connection.port !== filter.port) return false;
  if (filter.process === undefined) return true;
  return connection.process.toLowerCase().includes(filter.process.toLowerCase());
}

/** Pure: keeps only connections matching every given criterion. */
export function applyLaunchFilter(
  connections: readonly Connection[],
  filter: LaunchFilter,
): Connection[] {
  return connections.filter((c) => matches(c, filter));
}

/**
 * Decorates a source so UI and JSON mode only ever see matching connections;
 * adapters stay unaware of the filter.
 */
export function filterSource(source: NetworkSource, filter: LaunchFilter): NetworkSource {
  if (isEmptyLaunchFilter(filter)) return source;
  return {
    start: (onData, onError) =>
      source.start((connections) => onData(applyLaunchFilter(connections, filter)), onError),
    stop: () => source.stop(),
  };
}
