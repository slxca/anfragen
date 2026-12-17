import { describe, expect, it } from 'vitest';
import { isLoopback, stripZoneId } from '../../src/core/address.js';

describe('stripZoneId', () => {
  it('removes the zone id', () => {
    expect(stripZoneId('fe80::1%en1')).toBe('fe80::1');
  });

  it('leaves addresses without a zone id untouched', () => {
    expect(stripZoneId('10.0.0.1')).toBe('10.0.0.1');
  });
});

describe('isLoopback', () => {
  it('recognises loopback addresses', () => {
    expect(isLoopback('127.0.0.1')).toBe(true);
    expect(isLoopback('127.1.2.3')).toBe(true);
    expect(isLoopback('::1')).toBe(true);
    expect(isLoopback('::ffff:127.0.0.1')).toBe(true);
  });

  it('rejects everything else', () => {
    expect(isLoopback('10.0.0.1')).toBe(false);
    expect(isLoopback('1.127.0.0')).toBe(false);
  });
});
