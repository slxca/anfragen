/** Information about a newer release on the npm registry. */
export interface UpdateInfo {
  current: string;
  latest: string;
}

export const INSTALL_COMMAND = 'npm install -g anfragen@latest';

/** Parses "1.2.3" (optionally with a leading "v" or a pre-release suffix) into numbers. */
export function parseVersion(version: string): [number, number, number] | null {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** Positive if `b` is newer than `a`, negative if older, 0 if equal. */
function compareVersions(a: number[], b: number[]): number {
  const index = a.findIndex((part, i) => part !== b[i]);
  return index === -1 ? 0 : (b[index] ?? 0) - (a[index] ?? 0);
}

/** True only if `latest` is strictly newer; unparsable versions never trigger a notice. */
export function isNewerVersion(current: string, latest: string): boolean {
  const a = parseVersion(current);
  const b = parseVersion(latest);
  if (!a || !b) return false;
  return compareVersions(a, b) > 0;
}

/** One-line hint for the in-app header. */
export function formatUpdateHint(info: UpdateInfo): string {
  return `update ${info.current} → ${info.latest} available: ${INSTALL_COMMAND}`;
}

/** Multi-line message printed to the normal screen after the UI has quit. */
export function formatUpdateMessage(info: UpdateInfo): string {
  return [
    '',
    `anfragen ${info.latest} is available (you have ${info.current}).`,
    `Update with: ${INSTALL_COMMAND}`,
    '',
  ].join('\n');
}
