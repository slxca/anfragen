import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkForUpdate, readCurrentVersion } from '../src/update-check.js';

afterEach(() => vi.unstubAllGlobals());

function stubRegistry(version: string): void {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ version })));
}

describe('checkForUpdate', () => {
  it('returns info when the registry has a newer version', async () => {
    stubRegistry('999.0.0');
    const current = await readCurrentVersion();
    expect(await checkForUpdate({})).toEqual({ current, latest: '999.0.0' });
  });

  it('returns null when up to date', async () => {
    stubRegistry(await readCurrentVersion());
    expect(await checkForUpdate({})).toBeNull();
  });

  it('returns null when offline', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    expect(await checkForUpdate({})).toBeNull();
  });

  it('skips the network when disabled via env', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    expect(await checkForUpdate({ ANFRAGEN_NO_UPDATE_CHECK: '1' })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
