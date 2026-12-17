import { stripZoneId } from '../../core/address.js';
import type { RawConnection } from '../shared.js';

interface SocketCounters {
  bytesIn: number;
  bytesOut: number;
}

interface Owner {
  name: string;
  pid: number;
}

/** Unknown owner: without root, `ss` hides processes of other users. */
const UNKNOWN_OWNER: Owner = { name: 'unknown', pid: 0 };

/** "netid state recv-q send-q local peer [process]" - the process part may contain spaces. */
const SOCKET_LINE =
  /^(?<netid>tcp|udp)\S*\s+(?<state>\S+)\s+\d+\s+\d+\s+(?<local>\S+)\s+(?<peer>\S+)\s*(?<processText>.*)$/;

interface SocketFields {
  netid: string;
  state: string;
  local: string;
  peer: string;
  processText: string;
}

/** States without a live peer: nothing to show. */
const IGNORED_STATES = new Set(['LISTEN', 'TIME-WAIT']);

/**
 * Parses "192.168.1.5:443", "[2a00:1450::200e]:443", "127.0.0.53%lo:53".
 * Returns null for wildcards ("*:*", "0.0.0.0:*") that mean "not connected".
 */
export function parseSsEndpoint(text: string): { ip: string; port: number } | null {
  const colon = text.lastIndexOf(':');
  if (colon <= 0) return null;
  const port = Number(text.slice(colon + 1));
  const rawIp = text.slice(0, colon).replace(/^\[|\]$/g, '');
  if (!Number.isInteger(port) || rawIp === '*') return null;
  return { ip: stripZoneId(rawIp), port };
}

/**
 * Extracts the first owner from `users:(("firefox",pid=1234,fd=50),...)`.
 * Process names may contain spaces and commas, so match up to the closing quote.
 */
export function parseOwner(text: string): Owner {
  const match = /\("([^"]*)",pid=(\d+)/.exec(text);
  if (!match) return UNKNOWN_OWNER;
  return { name: match[1] ?? UNKNOWN_OWNER.name, pid: Number(match[2]) };
}

/**
 * Reads cumulative byte counters from the indented `-i` info line. They only
 * exist for TCP; missing counters are reported as 0.
 */
export function parseCounters(infoLine: string): SocketCounters {
  const read = (key: string): number => {
    const match = new RegExp(`\\b${key}:(\\d+)`).exec(infoLine);
    return match?.[1] ? Number(match[1]) : 0;
  };
  return { bytesIn: read('bytes_received'), bytesOut: read('bytes_sent') };
}

function splitSocketLine(line: string): SocketFields | null {
  const match = SOCKET_LINE.exec(line.trim());
  return match?.groups ? (match.groups as unknown as SocketFields) : null;
}

/** Parses one socket line (no info line). Returns null for listeners and garbage. */
export function parseSocketLine(line: string): RawConnection | null {
  const fields = splitSocketLine(line);
  if (!fields || IGNORED_STATES.has(fields.state)) return null;

  const remote = parseSsEndpoint(fields.peer);
  if (!remote) return null;

  const owner = parseOwner(fields.processText);
  const protocol = fields.netid === 'tcp' ? 'TCP' : 'UDP';
  return {
    id: `${owner.pid}:${protocol}:${fields.local}<->${fields.peer}`,
    protocol,
    process: owner.name,
    pid: owner.pid,
    remoteIp: remote.ip,
    remotePort: remote.port,
    bytesIn: 0,
    bytesOut: 0,
  };
}

/**
 * Parses the full output of `ss -tunpi`. Each socket line may be followed by
 * indented info lines; those belong to the socket directly above them.
 */
export function parseSsOutput(output: string): RawConnection[] {
  const result: RawConnection[] = [];
  let current: RawConnection | null = null;

  for (const line of output.split('\n')) {
    if (/^\s/.test(line)) {
      addCounters(current, line);
      continue;
    }
    current = parseSocketLine(line);
    if (current) result.push(current);
  }
  return result;
}

function addCounters(socket: RawConnection | null, infoLine: string): void {
  if (socket) Object.assign(socket, parseCounters(infoLine));
}
