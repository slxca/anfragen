import type { Connection } from '../types.js';

/**
 * Derives the traffic direction from the two rates (active means > 0).
 * An idle connection has no direction; it is reported as 'BOTH' because the
 * type has no "none" value and idle rows are not filtered by direction.
 */
export function deriveDirection(
  bytesInPerSec: number,
  bytesOutPerSec: number,
): Connection['direction'] {
  const receiving = bytesInPerSec > 0;
  const sending = bytesOutPerSec > 0;
  if (receiving && !sending) return 'IN';
  if (sending && !receiving) return 'OUT';
  return 'BOTH';
}
