import { useEffect, useRef, useState } from 'react';
import { createDnsCache, type DnsCache } from '../../core/dns-cache.js';
import type { Connection, NetworkSource } from '../../types.js';

export interface ConnectionsFeed {
  connections: Connection[];
  error: Error | null;
  /** True once the first sample arrived (sources need a moment to warm up). */
  ready: boolean;
}

/**
 * Subscribes to a NetworkSource and resolves hostnames in the background.
 * While paused, new samples are dropped so the screen stays frozen.
 */
export function useConnections(source: NetworkSource, paused: boolean): ConnectionsFeed {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [, setDnsTick] = useState(0);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const dns: DnsCache = createDnsCache({ onResolved: () => setDnsTick((n) => n + 1) });
    source.start((data) => {
      if (pausedRef.current) return;
      setReady(true);
      setConnections(data.map((c) => ({ ...c, remoteHost: dns.lookup(c.remoteIp) })));
    }, setError);
    return () => source.stop();
  }, [source]);

  return { connections, error, ready };
}
