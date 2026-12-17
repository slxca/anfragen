/** Raw reverse-DNS name plus what to show; the raw value is never lost. */
export interface SmartHost {
  raw: string;
  display: string;
}

interface Rule {
  pattern: RegExp;
  label: string;
}

/** Noisy cloud reverse-DNS names that tell the user nothing but the provider. */
const RULES: readonly Rule[] = [
  { pattern: /\.bc\.googleusercontent\.com$/, label: 'googlecloud' },
  { pattern: /^ec2-.+\.compute(-\d+)?\.amazonaws\.com$/, label: 'aws-ec2' },
  { pattern: /\.cloudfront\.net$/, label: 'cloudfront' },
];

/** Lower-cased, without the trailing root dot some resolvers return. */
function normalize(host: string): string {
  return host.trim().toLowerCase().replace(/\.$/, '');
}

/**
 * Shortens known cloud hostnames when `enabled`; everything else (including
 * plain IPs) is returned unchanged.
 */
export function smartHost(host: string, enabled = true): SmartHost {
  if (!enabled) return { raw: host, display: host };
  const normalized = normalize(host);
  const rule = RULES.find((r) => r.pattern.test(normalized));
  return { raw: host, display: rule ? rule.label : host };
}
