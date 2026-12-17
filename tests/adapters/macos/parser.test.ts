import { describe, expect, it } from 'vitest';
import {
  isHeaderLine,
  parseConnectionLine,
  parseEndpoint,
  parseProcessLabel,
  parseSample,
} from '../../../src/adapters/macos/parser.js';

const OWNER = { name: 'curl', pid: 42 };

const SAMPLE_1 = [
  ',bytes_in,bytes_out,',
  'launchd.1,0,0,',
  'tcp4 127.0.0.1:8021<->*:*,,,',
  'Discord Canary.1071,1000,2000,',
  'tcp4 192.168.178.161:56093<->17.57.146.58:5223,1000,2000,',
  'tcp6 fe80::86b:37f8:94de:f273%en1.54239<->fe80::8d0:324d:bf86:b915%en1.51428,500,100,',
  'udp4 *:*<->*:*,,,',
];

describe('isHeaderLine', () => {
  it('detects the nettop CSV header', () => {
    expect(isHeaderLine(',bytes_in,bytes_out,')).toBe(true);
    expect(isHeaderLine('curl.42,1,2,')).toBe(false);
  });
});

describe('parseProcessLabel', () => {
  it('parses simple names', () => {
    expect(parseProcessLabel('syslogd.781')).toEqual({ name: 'syslogd', pid: 781 });
  });

  it('keeps spaces and dots in the name', () => {
    expect(parseProcessLabel('Discord Canary.1071')).toEqual({ name: 'Discord Canary', pid: 1071 });
    expect(parseProcessLabel('com.apple.foo.99')).toEqual({ name: 'com.apple.foo', pid: 99 });
  });

  it('rejects labels without a numeric pid', () => {
    expect(parseProcessLabel('nopid')).toBeNull();
    expect(parseProcessLabel('name.abc')).toBeNull();
    expect(parseProcessLabel('.5')).toBeNull();
  });
});

describe('parseEndpoint', () => {
  it('parses IPv4 with colon separator', () => {
    expect(parseEndpoint('17.57.146.58:5223')).toEqual({ ip: '17.57.146.58', port: 5223 });
  });

  it('parses IPv6 with dot separator', () => {
    expect(parseEndpoint('::1.8021')).toEqual({ ip: '::1', port: 8021 });
    expect(parseEndpoint('2001:db8::1.443')).toEqual({ ip: '2001:db8::1', port: 443 });
  });

  it('keeps the zone id in the address', () => {
    expect(parseEndpoint('fe80::1%en1.51428')).toEqual({ ip: 'fe80::1%en1', port: 51428 });
  });

  it('returns null for wildcards and garbage', () => {
    expect(parseEndpoint('*:*')).toBeNull();
    expect(parseEndpoint('*.*')).toBeNull();
    expect(parseEndpoint('nonsense')).toBeNull();
    expect(parseEndpoint('')).toBeNull();
  });
});

describe('parseConnectionLine', () => {
  it('parses an IPv4 TCP connection', () => {
    const line = 'tcp4 192.168.178.161:56093<->17.57.146.58:5223,1073786,1853184,';
    expect(parseConnectionLine(line, OWNER)).toEqual({
      id: '42:TCP:192.168.178.161:56093<->17.57.146.58:5223',
      protocol: 'TCP',
      process: 'curl',
      pid: 42,
      remoteIp: '17.57.146.58',
      remotePort: 5223,
      bytesIn: 1073786,
      bytesOut: 1853184,
    });
  });

  it('parses an IPv6 connection and strips the zone id from the remote IP', () => {
    const line = 'tcp6 fe80::1%en1.54239<->fe80::2%en1.51428,34708,2140,';
    const result = parseConnectionLine(line, OWNER);
    expect(result?.remoteIp).toBe('fe80::2');
    expect(result?.remotePort).toBe(51428);
  });

  it('parses UDP with a concrete remote', () => {
    const result = parseConnectionLine('udp4 10.0.0.2:5353<->224.0.0.251:5353,10,20,', OWNER);
    expect(result?.protocol).toBe('UDP');
    expect(result?.remotePort).toBe(5353);
  });

  it('parses localhost connections (filtering is the UI layer\'s job)', () => {
    const result = parseConnectionLine('tcp4 127.0.0.1:50000<->127.0.0.1:8021,5,6,', OWNER);
    expect(result?.remoteIp).toBe('127.0.0.1');
  });

});

describe('parseConnectionLine on invalid input', () => {
  it.each([
    ['listener without counters', 'tcp4 127.0.0.1:8021<->*:*,,,'],
    ['wildcard remote with counters', 'udp4 *:51924<->*:*,0,1793,'],
    ['too few fields', 'tcp4 1.2.3.4:1<->5.6.7.8:2,10'],
    ['non-numeric counter', 'tcp4 1.2.3.4:1<->5.6.7.8:2,abc,5,'],
    ['negative counter', 'tcp4 1.2.3.4:1<->5.6.7.8:2,-1,5,'],
    ['unknown protocol', 'icmp 1.2.3.4:1<->5.6.7.8:2,1,2,'],
    ['missing arrow', 'tcp4 1.2.3.4:1,1,2,'],
    ['no space', 'tcp4,1,2,'],
    ['empty line', ''],
  ])('returns null for %s', (_name, line) => {
    expect(parseConnectionLine(line, OWNER)).toBeNull();
  });
});

describe('parseSample', () => {
  it('attributes connections to the preceding process line', () => {
    const result = parseSample(SAMPLE_1);
    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ process: 'Discord Canary', pid: 1071, remotePort: 5223 });
    expect(result[1]).toMatchObject({ process: 'Discord Canary', protocol: 'TCP', bytesIn: 500 });
  });

  it('ignores connection lines before any process line', () => {
    expect(parseSample(['tcp4 1.1.1.1:1<->2.2.2.2:2,1,2,'])).toEqual([]);
  });

  it('does not attribute lines to a process whose label is malformed', () => {
    const lines = ['garbage', 'tcp4 1.1.1.1:1<->2.2.2.2:2,1,2,'];
    expect(parseSample(lines)).toEqual([]);
  });

  it('skips blank lines and headers and survives malformed lines', () => {
    const lines = ['', ',bytes_in,bytes_out,', '???', 'curl.42,1,2,', 'tcp4 1.1.1.1:1<->2.2.2.2:2,1,2,'];
    expect(parseSample(lines)).toHaveLength(1);
  });
});
