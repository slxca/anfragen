import { describe, expect, it, vi } from 'vitest';
import { createDnsCache } from '../../src/core/dns-cache.js';

const flush = () => new Promise((resolve) => setImmediate(resolve));

describe('createDnsCache', () => {
  it('returns the IP immediately, then the hostname once resolved', async () => {
    const resolver = vi.fn().mockResolvedValue(['example.com']);
    const cache = createDnsCache({ resolver });

    expect(cache.lookup('1.2.3.4')).toBe('1.2.3.4');
    await flush();
    expect(cache.lookup('1.2.3.4')).toBe('example.com');
    expect(resolver).toHaveBeenCalledTimes(1);
  });

  it('does not start a second lookup while one is pending', async () => {
    const resolver = vi.fn().mockResolvedValue(['a.test']);
    const cache = createDnsCache({ resolver });

    cache.lookup('1.1.1.1');
    cache.lookup('1.1.1.1');
    await flush();
    expect(resolver).toHaveBeenCalledTimes(1);
  });

});

describe('createDnsCache failures and eviction', () => {
  it('falls back to the IP and caches failures', async () => {
    const resolver = vi.fn().mockRejectedValue(new Error('ENOTFOUND'));
    const cache = createDnsCache({ resolver });

    cache.lookup('9.9.9.9');
    await flush();
    expect(cache.lookup('9.9.9.9')).toBe('9.9.9.9');
    expect(resolver).toHaveBeenCalledTimes(1);
  });

  it('falls back to the IP when no hostnames are returned', async () => {
    const cache = createDnsCache({ resolver: async () => [] });
    cache.lookup('5.5.5.5');
    await flush();
    expect(cache.lookup('5.5.5.5')).toBe('5.5.5.5');
  });

  it('evicts the oldest entry beyond maxEntries', async () => {
    const resolver = vi.fn(async (ip: string) => [`host-${ip}`]);
    const cache = createDnsCache({ resolver, maxEntries: 2 });

    for (const ip of ['1.1.1.1', '2.2.2.2', '3.3.3.3']) {
      cache.lookup(ip);
      await flush();
    }
    expect(cache.lookup('3.3.3.3')).toBe('host-3.3.3.3');
    expect(cache.lookup('1.1.1.1')).toBe('1.1.1.1'); // evicted, re-queried
    await flush();
    expect(resolver).toHaveBeenCalledTimes(4);
  });

  it('notifies onResolved after a lookup', async () => {
    const onResolved = vi.fn();
    const cache = createDnsCache({ resolver: async () => ['x.test'], onResolved });
    cache.lookup('7.7.7.7');
    await flush();
    expect(onResolved).toHaveBeenCalledWith('7.7.7.7', 'x.test');
  });
});
