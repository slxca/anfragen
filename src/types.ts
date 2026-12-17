/** A single network connection with its current throughput. */
export interface Connection {
  id: string;
  protocol: 'TCP' | 'UDP';
  process: string;
  pid: number;
  remoteHost: string;
  remoteIp: string;
  port: number;
  bytesInPerSec: number;
  bytesOutPerSec: number;
  /** Which way data currently flows; derived from the two rates. */
  direction: 'IN' | 'OUT' | 'BOTH';
}

/** User-selected criteria for which connections to display. */
export interface NetworkFilter {
  protocol?: Connection['protocol'];
  direction?: 'in' | 'out' | 'all';
  hideLocalhost: boolean;
  search: string;
}

/** Pluggable data source (e.g. lsof/nettop today, a Rust binary later). */
export interface NetworkSource {
  start(
    onData: (connections: Connection[]) => void,
    onError: (error: Error) => void,
  ): void;
  stop(): void;
}
