import { describe, expect, it } from 'vitest';
import { parseCliArgs } from '../src/cli-args.js';

describe('parseCliArgs', () => {
  it('defaults to 50 ms', () => {
    expect(parseCliArgs([]).refreshMs).toBe(50);
  });
  it('accepts both flag forms', () => {
    expect(parseCliArgs(['--refresh-ms', '20']).refreshMs).toBe(20);
    expect(parseCliArgs(['--refresh-ms=10']).refreshMs).toBe(10);
  });
  it('rejects values below 10 and non-numbers', () => {
    expect(() => parseCliArgs(['--refresh-ms', '9'])).toThrow(/at least 10/);
    expect(() => parseCliArgs(['--refresh-ms', 'abc'])).toThrow(/whole number/);
    expect(() => parseCliArgs(['--refresh-ms'])).toThrow(/whole number/);
  });
  it('rejects unknown flags', () => {
    expect(() => parseCliArgs(['--nope'])).toThrow(/unknown option/);
  });
});

describe('--alert-mb', () => {
  it('defaults to 1 MB/s', () => {
    expect(parseCliArgs([]).alertMb).toBe(1);
  });
  it('accepts both forms and fractions', () => {
    expect(parseCliArgs(['--alert-mb', '5']).alertMb).toBe(5);
    expect(parseCliArgs(['--alert-mb=0.5']).alertMb).toBe(0.5);
  });
  it('rejects zero, negatives and non-numbers', () => {
    for (const bad of ['0', '-1', 'abc']) {
      expect(() => parseCliArgs(['--alert-mb', bad])).toThrow(/positive number/);
    }
    expect(() => parseCliArgs(['--alert-mb'])).toThrow(/positive number/);
  });
});

describe('filter and mode flags', () => {
  it('are off by default', () => {
    expect(parseCliArgs([])).toMatchObject({ json: false });
    expect(parseCliArgs([]).port).toBeUndefined();
    expect(parseCliArgs([]).process).toBeUndefined();
    expect(parseCliArgs([]).interface).toBeUndefined();
  });
  it('parses --port in both forms', () => {
    expect(parseCliArgs(['--port', '443']).port).toBe(443);
    expect(parseCliArgs(['--port=8080']).port).toBe(8080);
  });
  it('rejects bad ports', () => {
    for (const bad of ['0', '65536', '1.5', 'abc', '']) {
      expect(() => parseCliArgs(['--port', bad])).toThrow(/between 1 and 65535/);
    }
    expect(() => parseCliArgs(['--port'])).toThrow(/between 1 and 65535/);
  });
  it('parses --process and --interface names', () => {
    const o = parseCliArgs(['--process', ' Chrome ', '--interface=en0']);
    expect(o.process).toBe('Chrome');
    expect(o.interface).toBe('en0');
  });
  it('rejects empty names', () => {
    expect(() => parseCliArgs(['--process', ' '])).toThrow(/needs a name/);
    expect(() => parseCliArgs(['--interface'])).toThrow(/needs a name/);
  });
  it('parses --json as a switch without value', () => {
    expect(parseCliArgs(['--json']).json).toBe(true);
    expect(() => parseCliArgs(['--json=1'])).toThrow(/unknown option/);
  });
  it('combines flags in any order', () => {
    const o = parseCliArgs(['--json', '--port', '53', '--refresh-ms=100']);
    expect(o).toMatchObject({ json: true, port: 53, refreshMs: 100 });
  });
});
