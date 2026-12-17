import { describe, expect, it } from 'vitest';
import { createNetworkSource } from '../../src/adapters/index.js';
import { LinuxNetworkSource } from '../../src/adapters/linux/source.js';
import { MacosNetworkSource } from '../../src/adapters/macos/source.js';

describe('createNetworkSource', () => {
  it('selects the macOS adapter on darwin', () => {
    expect(createNetworkSource('darwin')).toBeInstanceOf(MacosNetworkSource);
  });

  it('selects the Linux adapter on linux', () => {
    expect(createNetworkSource('linux')).toBeInstanceOf(LinuxNetworkSource);
  });

  it('throws a helpful error elsewhere', () => {
    expect(() => createNetworkSource('win32')).toThrow(/Unsupported platform "win32".*macOS.*Linux/);
  });
});
