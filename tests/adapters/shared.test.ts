import { describe, expect, it } from 'vitest';
import { parseSample } from '../../src/adapters/macos/parser.js';
import { computeConnections, ratePerSecond, toSnapshot } from '../../src/adapters/shared.js';

const SAMPLE_1 = [
  ',bytes_in,bytes_out,',
  'Discord Canary.1071,1000,2000,',
  'tcp4 192.168.178.161:56093<->17.57.146.58:5223,1000,2000,',
];

describe('ratePerSecond', () => {
  it('divides the byte delta by elapsed seconds', () => {
    expect(ratePerSecond(1000, 3000, 2)).toBe(1000);
    expect(ratePerSecond(0, 500, 1)).toBe(500);
  });

  it('handles fractional intervals', () => {
    expect(ratePerSecond(0, 100, 0.5)).toBe(200);
  });

  it('returns 0 for no change, counter resets or invalid intervals', () => {
    expect(ratePerSecond(100, 100, 1)).toBe(0);
    expect(ratePerSecond(500, 100, 1)).toBe(0);
    expect(ratePerSecond(0, 100, 0)).toBe(0);
    expect(ratePerSecond(0, 100, -1)).toBe(0);
  });
});

describe('computeConnections', () => {
  const sample2 = parseSample([
    'Discord Canary.1071,0,0,',
    'tcp4 192.168.178.161:56093<->17.57.146.58:5223,3000,2600,',
    'tcp4 192.168.178.161:60000<->8.8.8.8:443,700,300,',
  ]);

  it('computes per-direction rates from two samples', () => {
    const previous = toSnapshot(parseSample(SAMPLE_1));
    const [first] = computeConnections(previous, sample2, 2);
    expect(first).toMatchObject({
      process: 'Discord Canary',
      pid: 1071,
      remoteIp: '17.57.146.58',
      remoteHost: '17.57.146.58',
      port: 5223,
      protocol: 'TCP',
      bytesInPerSec: 1000, // (3000 - 1000) / 2s
      bytesOutPerSec: 300, // (2600 - 2000) / 2s
    });
  });

  it('reports 0 rate for connections not seen in the previous sample', () => {
    const previous = toSnapshot(parseSample(SAMPLE_1));
    const result = computeConnections(previous, sample2, 1);
    expect(result[1]).toMatchObject({ bytesInPerSec: 0, bytesOutPerSec: 0 });
  });

  it('drops connections that disappeared', () => {
    const previous = toSnapshot(parseSample(SAMPLE_1));
    expect(computeConnections(previous, [], 1)).toEqual([]);
  });
});

describe('computeConnections stall protection', () => {
  it('does not turn a tiny elapsed gap into a spike', () => {
    const previous = toSnapshot([{ id: 'a', protocol: 'TCP', process: 'p', pid: 1, remoteIp: '1.1.1.1', remotePort: 1, bytesIn: 0, bytesOut: 0 }]);
    const [c] = computeConnections(previous, [{ id: 'a', protocol: 'TCP', process: 'p', pid: 1, remoteIp: '1.1.1.1', remotePort: 1, bytesIn: 1000, bytesOut: 0 }], 0.001);
    expect(c?.bytesInPerSec).toBe(2000);
  });
});
