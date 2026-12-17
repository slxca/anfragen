import type { GroupedConnection } from '../../core/group.js';
import { smartHost } from '../../core/smart-domain.js';
import type { Row } from './group.js';

/** Maps a grouped connection to its display row; only the shown host is shortened. */
export function toRow(group: GroupedConnection, smartDomain: boolean): Row {
  return {
    key: group.key,
    protocol: group.protocol,
    process: group.process,
    host: smartHost(group.remoteHost, smartDomain).display,
    port: group.port,
    count: group.count,
    inPerSec: group.bytesInPerSec,
    outPerSec: group.bytesOutPerSec,
    total: group.totalIn + group.totalOut,
    direction: group.direction,
  };
}
