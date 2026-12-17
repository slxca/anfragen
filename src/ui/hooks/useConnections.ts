import { useEffect, useRef, useState } from 'react';
import { createDnsCache, type DnsCache } from '../../core/dns-cache.js';
import { addSample, emptyTotals, type SessionTotals } from '../../core/session-totals.js';
import type { Connection, NetworkSource } from '../../types.js';

const DNS_BATCH_MS = 100;
/** A stalled loop must not credit minutes of traffic to one sample. */
const MAX_ELAPSED_SEC = 5;

export interface ConnectionsFeed {
  connections: Connection[];
  /** Bytes moved since start; measured on every sample, before any filtering. */
  totals: SessionTotals;
  error: Error | null;
  /** True once the first sample arrived (sources need a moment to warm up). */
  ready: boolean;
}

/** Many DNS lookups finish in a burst; one re-render per burst is enough. */
function createBatcher(run: () => void, delayMs: number): { trigger: () => void; cancel: () => void } {
  let timer: NodeJS.Timeout | undefined;
  return {
    trigger: () => {
      timer ??= setTimeout(() => {
        timer = undefined;
        run();
      }, delayMs);
    },
    cancel: () => clearTimeout(timer),
  };
}

/**
 * Subscribes to a NetworkSource and resolves hostnames in the background.
 * While paused, new samples are dropped so the screen stays frozen.
 */
export function useConnections(source: NetworkSource, paused: boolean): ConnectionsFeed {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [totals, setTotals] = useState<SessionTotals>(emptyTotals);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [, setDnsTick] = useState(0);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const batcher = createBatcher(() => setDnsTick((n) => n + 1), DNS_BATCH_MS);
    const dns: DnsCache = createDnsCache({ onResolved: batcher.trigger });
    let accumulated = emptyTotals();
    let lastSampleAt = Date.now();
    source.start((data) => {
      const now = Date.now();
      const elapsedSec = Math.min(MAX_ELAPSED_SEC, (now - lastSampleAt) / 1000);
      lastSampleAt = now;
      if (pausedRef.current) return;
      accumulated = addSample(accumulated, data, elapsedSec, now);
      setTotals(accumulated);
      setReady(true);
      setConnections(data.map((c) => ({ ...c, remoteHost: dns.lookup(c.remoteIp) })));
    }, setError);
    return () => {
      batcher.cancel();
      source.stop();
    };
  }, [source]);

  return { connections, totals, error, ready };
}
