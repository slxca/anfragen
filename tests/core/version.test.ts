import { describe, expect, it } from 'vitest';
import {
  INSTALL_COMMAND,
  formatUpdateHint,
  formatUpdateMessage,
  isNewerVersion,
  parseVersion,
} from '../../src/core/version.js';

describe('parseVersion', () => {
  it('parses plain, v-prefixed and pre-release versions', () => {
    expect(parseVersion('1.2.3')).toEqual([1, 2, 3]);
    expect(parseVersion('v10.0.1')).toEqual([10, 0, 1]);
    expect(parseVersion('2.0.0-beta.1')).toEqual([2, 0, 0]);
  });

  it('returns null for garbage', () => {
    expect(parseVersion('latest')).toBeNull();
  });
});

describe('isNewerVersion', () => {
  it('detects newer major, minor and patch', () => {
    expect(isNewerVersion('1.1.0', '2.0.0')).toBe(true);
    expect(isNewerVersion('1.1.0', '1.2.0')).toBe(true);
    expect(isNewerVersion('1.1.0', '1.1.1')).toBe(true);
  });

  it('compares numerically, not lexically', () => {
    expect(isNewerVersion('1.9.0', '1.10.0')).toBe(true);
  });

  it('is false for equal, older or unparsable versions', () => {
    expect(isNewerVersion('1.1.0', '1.1.0')).toBe(false);
    expect(isNewerVersion('1.2.0', '1.1.9')).toBe(false);
    expect(isNewerVersion('1.1.0', 'oops')).toBe(false);
  });
});

describe('formatting', () => {
  const info = { current: '1.1.0', latest: '1.2.0' };

  it('mentions both versions and the install command', () => {
    expect(formatUpdateHint(info)).toContain('1.2.0');
    expect(formatUpdateMessage(info)).toContain(INSTALL_COMMAND);
    expect(formatUpdateMessage(info)).toContain('1.1.0');
  });
});
