import { describe, expect, it } from 'vitest';
import {
  parseCounters,
  parseOwner,
  parseSocketLine,
  parseSsEndpoint,
  parseSsOutput,
} from '../../../src/adapters/linux/parser.js';

const HEADER = 'Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process';

/** Realistic `ss -tunpi` output: TCP+info lines, IPv6, UDP, listener, no-owner row. */
const FIXTURE = [
  HEADER,
  'tcp   ESTAB  0      0      192.168.1.10:54321 142.250.185.46:443 users:(("firefox",pid=1234,fd=50))',
  '\t cubic wscale:7,7 rto:204 rtt:3.5/1.2 bytes_sent:5120 bytes_acked:5120 bytes_received:204800 segs_out:40',
  'tcp   ESTAB  0      0      [2a02:8071::10]:40000 [2a00:1450:4001::200e]:443 users:(("Web Content",pid=1301,fd=9))',
  '\t cubic wscale:7,7 bytes_sent:100 bytes_received:200 segs_in:3',
  'tcp   LISTEN 0      128    0.0.0.0:22 0.0.0.0:*',
  '\t cubic cwnd:10',
  'tcp   TIME-WAIT 0   0      192.168.1.10:40404 93.184.216.34:80',
  'udp   ESTAB  0      0      192.168.1.10:51820 203.0.113.7:51820 users:(("wg",pid=77,fd=3))',
  'udp   UNCONN 0      0      127.0.0.53%lo:53 0.0.0.0:*',
  'tcp   ESTAB  0      0      10.0.0.5:22 10.0.0.9:50000',
  '\t cubic bytes_sent:1 bytes_received:2',
].join('\n');

describe('parseSsEndpoint', () => {
  it('parses IPv4', () => {
    expect(parseSsEndpoint('142.250.185.46:443')).toEqual({ ip: '142.250.185.46', port: 443 });
  });

  it('parses bracketed IPv6 and strips the zone id', () => {
    expect(parseSsEndpoint('[fe80::1%eth0]:546')).toEqual({ ip: 'fe80::1', port: 546 });
  });

  it('returns null for wildcards', () => {
    expect(parseSsEndpoint('0.0.0.0:*')).toBeNull();
    expect(parseSsEndpoint('*:*')).toBeNull();
    expect(parseSsEndpoint('garbage')).toBeNull();
  });
});

describe('parseOwner', () => {
  it('reads name and pid', () => {
    expect(parseOwner('users:(("firefox",pid=1234,fd=50))')).toEqual({ name: 'firefox', pid: 1234 });
  });

  it('keeps spaces in the name and takes the first owner', () => {
    const text = 'users:(("Web Content",pid=1301,fd=9),("other",pid=2,fd=1))';
    expect(parseOwner(text)).toEqual({ name: 'Web Content', pid: 1301 });
  });

  it('falls back to unknown when ss hides the owner', () => {
    expect(parseOwner('')).toEqual({ name: 'unknown', pid: 0 });
  });
});

describe('parseCounters', () => {
  it('reads received/sent bytes without confusing bytes_acked', () => {
    const line = '\t cubic bytes_sent:5120 bytes_acked:4000 bytes_received:204800';
    expect(parseCounters(line)).toEqual({ bytesIn: 204800, bytesOut: 5120 });
  });

  it('returns zeros when counters are missing', () => {
    expect(parseCounters('\t cubic cwnd:10')).toEqual({ bytesIn: 0, bytesOut: 0 });
  });
});

describe('parseSocketLine', () => {
  it('parses an established TCP connection', () => {
    const line = FIXTURE.split('\n')[1] ?? '';
    expect(parseSocketLine(line)).toMatchObject({
      protocol: 'TCP',
      process: 'firefox',
      pid: 1234,
      remoteIp: '142.250.185.46',
      remotePort: 443,
    });
  });

  it('skips the header, listeners and TIME-WAIT sockets', () => {
    expect(parseSocketLine(HEADER)).toBeNull();
    expect(parseSocketLine('tcp   LISTEN 0 128 0.0.0.0:22 0.0.0.0:*')).toBeNull();
    expect(parseSocketLine('tcp   TIME-WAIT 0 0 1.2.3.4:5 6.7.8.9:80')).toBeNull();
  });
});

describe('parseSsOutput', () => {
  const result = parseSsOutput(FIXTURE);

  it('keeps only real connections', () => {
    expect(result.map((c) => c.remoteIp)).toEqual([
      '142.250.185.46',
      '2a00:1450:4001::200e',
      '203.0.113.7',
      '10.0.0.9',
    ]);
  });

  it('attaches counters from the info line below each socket', () => {
    expect(result[0]).toMatchObject({ bytesIn: 204800, bytesOut: 5120 });
    expect(result[1]).toMatchObject({ bytesIn: 200, bytesOut: 100, process: 'Web Content' });
  });

  it('does not leak counters of a skipped listener onto the next socket', () => {
    expect(result[2]).toMatchObject({ protocol: 'UDP', bytesIn: 0, bytesOut: 0 });
  });

  it('handles sockets without owner and gives unique ids', () => {
    expect(result[3]).toMatchObject({ process: 'unknown', pid: 0, bytesIn: 2, bytesOut: 1 });
    expect(new Set(result.map((c) => c.id)).size).toBe(result.length);
  });

  it('returns an empty list for empty output', () => {
    expect(parseSsOutput('')).toEqual([]);
  });
});
