import type { Connection, NetworkFilter } from '../types.js';
import { isLoopback } from './address.js';

function matchesDirection(
  connection: Connection,
  direction: NetworkFilter['direction'],
): boolean {
  if (direction === 'in') return connection.bytesInPerSec > 0;
  if (direction === 'out') return connection.bytesOutPerSec > 0;
  return true;
}

function matchesSearch(connection: Connection, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (needle === '') return true;
  const haystack = [
    connection.process,
    connection.remoteHost,
    connection.remoteIp,
    String(connection.pid),
    String(connection.port),
  ];
  return haystack.some((field) => field.toLowerCase().includes(needle));
}

/** Pure: returns only the connections that satisfy every filter criterion. */
export function applyFilter(
  connections: readonly Connection[],
  filter: NetworkFilter,
): Connection[] {
  return connections.filter(
    (c) =>
      (filter.protocol === undefined || c.protocol === filter.protocol) &&
      matchesDirection(c, filter.direction) &&
      !(filter.hideLocalhost && isLoopback(c.remoteIp)) &&
      matchesSearch(c, filter.search),
  );
}
