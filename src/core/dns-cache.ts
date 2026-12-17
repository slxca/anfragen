import { promises as dns } from 'node:dns';

export type ReverseResolver = (ip: string) => Promise<string[]>;

export interface DnsCacheOptions {
  /** Defaults to node's dns.reverse; injectable for tests. */
  resolver?: ReverseResolver;
  maxEntries?: number;
  /** Called after a background lookup finished so the UI can re-render. */
  onResolved?: (ip: string, host: string) => void;
}

export interface DnsCache {
  /** Returns the cached hostname immediately, or the IP while a lookup runs. */
  lookup(ip: string): string;
}

const DEFAULT_MAX_ENTRIES = 500;

/**
 * Non-blocking reverse DNS cache. Never awaits: callers get the IP as
 * fallback until the hostname is known. Failed lookups are cached as the IP
 * so unresolvable addresses are not queried again and again.
 */
export function createDnsCache(options: DnsCacheOptions = {}): DnsCache {
  const resolver = options.resolver ?? dns.reverse;
  const maxEntries = options.maxEntries ?? DEFAULT_MAX_ENTRIES;
  const cache = new Map<string, string>();
  const pending = new Set<string>();

  // Map keeps insertion order, so the first key is the oldest entry.
  function store(ip: string, host: string): void {
    cache.delete(ip);
    cache.set(ip, host);
    if (cache.size <= maxEntries) return;
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }

  async function resolve(ip: string): Promise<void> {
    pending.add(ip);
    try {
      const hosts = await resolver(ip);
      const host = hosts[0] ?? ip;
      store(ip, host);
      options.onResolved?.(ip, host);
    } catch {
      store(ip, ip);
    } finally {
      pending.delete(ip);
    }
  }

  function lookup(ip: string): string {
    const cached = cache.get(ip);
    if (cached !== undefined) return cached;
    if (!pending.has(ip)) void resolve(ip);
    return ip;
  }

  return { lookup };
}
