/**
 * Moves the selection by `delta` rows within `keys`, clamped at both ends.
 * Without a (still existing) selection, the first move picks the first row.
 */
export function moveSelection(
  keys: readonly string[],
  current: string | null,
  delta: number,
): string | null {
  if (keys.length === 0) return null;
  const index = current === null ? -1 : keys.indexOf(current);
  if (index === -1) return keys[0] ?? null;
  const next = Math.min(keys.length - 1, Math.max(0, index + delta));
  return keys[next] ?? null;
}
