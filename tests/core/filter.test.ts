import { describe, expect, it } from 'vitest';
import type { Connection, NetworkFilter } from '../../src/types.js';
import { applyFilter } from '../../src/core/filter.js';

function conn(overrides: Partial<Connection> = {}): Connection {
  return {
    id: 'c1',
    protocol: 'TCP',
    process: 'curl',
    pid: 100,
    remoteHost: 'example.com',
    remoteIp: '93.184.216.34',
    port: 443,
    bytesInPerSec: 10,
    bytesOutPerSec: 10,
    direction: 'BOTH',
    ...overrides,
  };
}

const noFilter: NetworkFilter = { hideLocalhost: false, search: '' };

describe('applyFilter', () => {
  it('keeps everything with an empty filter', () => {
    const list = [conn(), conn({ id: 'c2' })];
    expect(applyFilter(list, noFilter)).toHaveLength(2);
  });

  it('filters by protocol', () => {
    const list = [conn(), conn({ id: 'u', protocol: 'UDP' })];
    const result = applyFilter(list, { ...noFilter, protocol: 'UDP' });
    expect(result.map((c) => c.id)).toEqual(['u']);
  });

  it('filters by direction', () => {
    const inOnly = conn({ id: 'in', bytesOutPerSec: 0 });
    const outOnly = conn({ id: 'out', bytesInPerSec: 0 });
    expect(applyFilter([inOnly, outOnly], { ...noFilter, direction: 'in' })).toEqual([inOnly]);
    expect(applyFilter([inOnly, outOnly], { ...noFilter, direction: 'out' })).toEqual([outOnly]);
    expect(applyFilter([inOnly, outOnly], { ...noFilter, direction: 'all' })).toHaveLength(2);
  });

});

describe('applyFilter by localhost, search and combination', () => {
  it('hides localhost connections only when requested', () => {
    const local = conn({ id: 'l', remoteIp: '127.0.0.1' });
    const v6 = conn({ id: 'v6', remoteIp: '::1' });
    const remote = conn({ id: 'r' });
    const hidden = applyFilter([local, v6, remote], { ...noFilter, hideLocalhost: true });
    expect(hidden.map((c) => c.id)).toEqual(['r']);
    expect(applyFilter([local, v6, remote], noFilter)).toHaveLength(3);
  });

  it('searches process, host, ip, pid and port case-insensitively', () => {
    const a = conn({ id: 'a', process: 'Firefox' });
    const b = conn({ id: 'b', remoteHost: 'github.com', pid: 4242, port: 22 });
    const search = (s: string) =>
      applyFilter([a, b], { ...noFilter, search: s }).map((c) => c.id);
    expect(search('firefox')).toEqual(['a']);
    expect(search('GITHUB')).toEqual(['b']);
    expect(search('4242')).toEqual(['b']);
    expect(search('93.184')).toEqual(['a', 'b']);
    expect(search('nomatch')).toEqual([]);
  });

  it('combines criteria and does not mutate the input', () => {
    const list = [conn(), conn({ id: 'u', protocol: 'UDP' })];
    const copy = [...list];
    const result = applyFilter(list, { ...noFilter, protocol: 'TCP', search: 'curl' });
    expect(result).toHaveLength(1);
    expect(list).toEqual(copy);
  });
});
