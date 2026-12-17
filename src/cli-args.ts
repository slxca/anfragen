export interface CliOptions {
  /** How often the UI redraws; independent of the adapter's polling rate. */
  refreshMs: number;
  /** Rows at or above this rate (MB/s) are highlighted. */
  alertMb: number;
  /** Only show connections to this remote port. */
  port?: number;
  /** Only show connections whose process name contains this text (case-insensitive). */
  process?: string;
  /** Only show traffic of this network interface (needs adapter support). */
  interface?: string;
  /** Headless mode: stream newline-delimited JSON instead of showing the UI. */
  json: boolean;
}

export const DEFAULT_REFRESH_MS = 50;
export const MIN_REFRESH_MS = 10;
export const DEFAULT_ALERT_MB = 1;

function parseRefreshMs(raw: string): number {
  const value = Number(raw);
  if (raw.trim() === '' || !Number.isInteger(value)) {
    throw new Error('--refresh-ms needs a whole number of milliseconds');
  }
  if (value < MIN_REFRESH_MS) {
    throw new Error(`--refresh-ms must be at least ${MIN_REFRESH_MS}`);
  }
  return value;
}

function parseAlertMb(raw: string): number {
  const value = Number(raw);
  if (raw.trim() === '' || !Number.isFinite(value) || value <= 0) {
    throw new Error('--alert-mb needs a positive number of megabytes per second');
  }
  return value;
}

function parsePort(raw: string): number {
  const value = Number(raw);
  if (raw.trim() === '' || !Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error('--port needs a whole number between 1 and 65535');
  }
  return value;
}

function parseName(flag: string, raw: string): string {
  if (raw.trim() === '') throw new Error(`${flag} needs a name`);
  return raw.trim();
}

/** Flags that take a value; each handler validates and stores it. */
const VALUE_FLAGS: Record<string, (options: CliOptions, raw: string) => void> = {
  '--refresh-ms': (o, raw) => void (o.refreshMs = parseRefreshMs(raw)),
  '--alert-mb': (o, raw) => void (o.alertMb = parseAlertMb(raw)),
  '--port': (o, raw) => void (o.port = parsePort(raw)),
  '--process': (o, raw) => void (o.process = parseName('--process', raw)),
  '--interface': (o, raw) => void (o.interface = parseName('--interface', raw)),
};

/** Splits "--flag=value" into its parts; the value is undefined for "--flag". */
function splitFlag(arg: string): [string, string | undefined] {
  const eq = arg.indexOf('=');
  return eq === -1 ? [arg, undefined] : [arg.slice(0, eq), arg.slice(eq + 1)];
}

/** Applies the argument at `index`; returns the index of the last argument it consumed. */
function applyArg(options: CliOptions, args: readonly string[], index: number): number {
  const [flag, inlineValue] = splitFlag(args[index] as string);
  if (flag === '--json' && inlineValue === undefined) {
    options.json = true;
    return index;
  }
  const handler = VALUE_FLAGS[flag];
  if (!handler) throw new Error(`unknown option: ${args[index]}`);
  if (inlineValue !== undefined) {
    handler(options, inlineValue);
    return index;
  }
  handler(options, args[index + 1] ?? '');
  return index + 1;
}

/** Parses `--flag <value>` / `--flag=<value>` and `--json`; unknown flags are rejected. */
export function parseCliArgs(args: readonly string[]): CliOptions {
  const options: CliOptions = {
    refreshMs: DEFAULT_REFRESH_MS,
    alertMb: DEFAULT_ALERT_MB,
    json: false,
  };
  for (let i = 0; i < args.length; i++) i = applyArg(options, args, i);
  return options;
}
