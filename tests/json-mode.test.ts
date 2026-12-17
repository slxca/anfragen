import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { runJsonMode } from '../src/json-mode.js';
import type { Connection, NetworkSource } from '../src/types.js';

const c: Connection = {
  id: 'a', protocol: 'TCP', process: 'curl', pid: 1, remoteHost: '10.0.0.1', remoteIp: '10.0.0.1',
  port: 443, bytesInPerSec: 5, bytesOutPerSec: 0, direction: 'IN',
};

function collector(): { stream: Writable; chunks: string[] } {
  const chunks: string[] = [];
  const stream = new Writable({ write: (chunk, _e, done) => (chunks.push(String(chunk)), done()) });
  return { stream, chunks };
}

describe('runJsonMode', () => {
  it('writes one JSON line per tick and stops cleanly on SIGINT', async () => {
    let stopped = false;
    const source: NetworkSource = {
      start: (onData) => {
        onData([c]);
        onData([c]);
        setImmediate(() => process.emit('SIGINT'));
      },
      stop: () => { stopped = true; },
    };
    const out = collector();
    await runJsonMode(source, out.stream, collector().stream);
    const lines = out.chunks.join('').trimEnd().split('\n');
    expect(lines).toHaveLength(2);
    expect(JSON.parse(lines[0] as string).connections[0].process).toBe('curl');
    expect(stopped).toBe(true);
  });

  it('reports adapter errors on stderr, not stdout', async () => {
    const source: NetworkSource = {
      start: (_d, onError) => {
        onError(new Error('boom'));
        setImmediate(() => process.emit('SIGTERM'));
      },
      stop: () => undefined,
    };
    const out = collector();
    const err = collector();
    await runJsonMode(source, out.stream, err.stream);
    expect(out.chunks).toEqual([]);
    expect(err.chunks.join('')).toContain('boom');
  });
});
