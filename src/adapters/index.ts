import type { NetworkSource } from '../types.js';
import { LinuxNetworkSource } from './linux/source.js';
import { MacosNetworkSource } from './macos/source.js';

/**
 * Picks the NetworkSource for the given platform (defaults to the current one).
 * @throws Error with a helpful message on unsupported platforms.
 */
export function createNetworkSource(platform: NodeJS.Platform = process.platform): NetworkSource {
  switch (platform) {
    case 'darwin':
      return new MacosNetworkSource();
    case 'linux':
      return new LinuxNetworkSource();
    default:
      throw new Error(
        `Unsupported platform "${platform}". anfragen currently supports macOS (darwin) and Linux.`,
      );
  }
}
