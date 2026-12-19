import { readFile } from 'node:fs/promises';
import { isNewerVersion, type UpdateInfo } from './core/version.js';

const REGISTRY_URL = 'https://registry.npmjs.org/anfragen/latest';
const TIMEOUT_MS = 3000;

/** Reads our own version from package.json (one level above both src/ and dist/). */
export async function readCurrentVersion(): Promise<string> {
  const url = new URL('../package.json', import.meta.url);
  const pkg = JSON.parse(await readFile(url, 'utf8')) as { version?: string };
  return pkg.version ?? '0.0.0';
}

function isDisabled(env: NodeJS.ProcessEnv): boolean {
  return Boolean(env['ANFRAGEN_NO_UPDATE_CHECK'] || env['NO_UPDATE_NOTIFIER'] || env['CI']);
}

async function fetchLatestVersion(): Promise<string | null> {
  const response = await fetch(REGISTRY_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) return null;
  const body = (await response.json()) as { version?: unknown };
  return typeof body.version === 'string' ? body.version : null;
}

/**
 * Resolves with update info if a newer version is published, otherwise null.
 * Never rejects: being offline or rate-limited must not affect the tool.
 */
export async function checkForUpdate(
  env: NodeJS.ProcessEnv = process.env,
): Promise<UpdateInfo | null> {
  if (isDisabled(env)) return null;
  try {
    const [current, latest] = await Promise.all([readCurrentVersion(), fetchLatestVersion()]);
    if (latest === null || !isNewerVersion(current, latest)) return null;
    return { current, latest };
  } catch {
    return null;
  }
}
