import { stripZoneId } from '../../core/address.js';
import type { Connection } from '../../types.js';
import type { RawConnection } from '../shared.js';

interface Owner {
  name: string;
  pid: number;
}

interface Endpoint {
  ip: string;
  port: number;
}

/** True for the CSV header nettop prints at the start of every sample. */
export function isHeaderLine(line: string): boolean {
  return line.startsWith(',bytes_in');
}

/**
 * Parses "Discord Canary.1071" into name + pid.
 * Names may contain dots and spaces, so only the LAST dot separates the pid.
 */
export function parseProcessLabel(label: string): Owner | null {
  const dot = label.lastIndexOf('.');
  if (dot <= 0) return null;
  const pid = Number(label.slice(dot + 1));
  if (!Number.isInteger(pid) || pid < 0) return null;
  return { name: label.slice(0, dot), pid };
}

/**
 * Splits "192.168.0.2:5000" (IPv4) or "fe80::1%en1.5000" / "::1.8021" (IPv6).
 * nettop uses ':' before the port for IPv4 but '.' for IPv6, because IPv6
 * addresses already contain colons. Returns null for wildcards like "*.*".
 */
export function parseEndpoint(text: string): Endpoint | null {
  const separator = text.includes(':') && !isIpv6(text) ? ':' : '.';
  const cut = text.lastIndexOf(separator);
  if (cut <= 0) return null;
  const ip = text.slice(0, cut);
  const port = Number(text.slice(cut + 1));
  if (ip === '*' || !Number.isInteger(port)) return null;
  return { ip, port };
}

/** IPv6 endpoints contain more than one ':'; IPv4 "host:port" has exactly one. */
function isIpv6(text: string): boolean {
  return text.split(':').length > 2;
}

interface ConnectionTarget {
  protocol: Connection['protocol'];
  /** "local<->remote" exactly as nettop printed it; makes the id stable. */
  pair: string;
  remote: Endpoint;
}

/** Splits "tcp4 192.168.1.5:5000<->17.57.146.58:5223" into protocol and remote. */
function parseTarget(name: string): ConnectionTarget | null {
  const space = name.indexOf(' ');
  if (space === -1) return null;
  const protocol = parseProtocol(name.slice(0, space));
  const pair = name.slice(space + 1);
  const [local, remoteText] = pair.split('<->');
  if (!protocol || !local || !remoteText) return null;

  const remote = parseEndpoint(remoteText);
  return remote ? { protocol, pair, remote } : null;
}

/**
 * Parses one connection line, e.g.
 * "tcp4 192.168.1.5:5000<->17.57.146.58:5223,1073786,1853184,".
 * Returns null for listeners, wildcards, lines without counters and garbage.
 */
export function parseConnectionLine(line: string, owner: Owner): RawConnection | null {
  const [name = '', inField, outField] = line.split(',');
  const bytesIn = parseCounter(inField);
  const bytesOut = parseCounter(outField);
  if (bytesIn === null || bytesOut === null) return null;

  const target = parseTarget(name);
  if (!target) return null;
  return {
    id: `${owner.pid}:${target.protocol}:${target.pair}`,
    protocol: target.protocol,
    process: owner.name,
    pid: owner.pid,
    remoteIp: stripZoneId(target.remote.ip),
    remotePort: target.remote.port,
    bytesIn,
    bytesOut,
  };
}

function parseProtocol(prefix: string): Connection['protocol'] | null {
  if (prefix.startsWith('tcp')) return 'TCP';
  if (prefix.startsWith('udp')) return 'UDP';
  return null;
}

/** Empty or non-numeric counters mean "no data"; negative values are invalid. */
function parseCounter(field: string | undefined): number | null {
  if (field === undefined || field.trim() === '') return null;
  const value = Number(field);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

function isIgnorable(line: string): boolean {
  return line.trim() === '' || isHeaderLine(line);
}

/** First CSV field: process label or "tcp4 local<->remote". */
function labelOf(line: string): string {
  return line.split(',')[0] ?? '';
}

function parseOwnedLine(line: string, owner: Owner | null): RawConnection | null {
  return owner ? parseConnectionLine(line, owner) : null;
}

/**
 * Parses all lines of ONE nettop sample (header excluded). Process lines
 * ("name.pid,in,out,") set the owner of the connection lines that follow.
 */
export function parseSample(lines: string[]): RawConnection[] {
  const result: RawConnection[] = [];
  let owner: Owner | null = null;

  for (const line of lines) {
    if (isIgnorable(line)) continue;
    const label = labelOf(line);
    if (!/^(tcp|udp)\d* /.test(label)) {
      owner = parseProcessLabel(label);
      continue;
    }
    const connection = parseOwnedLine(line, owner);
    if (connection) result.push(connection);
  }
  return result;
}
