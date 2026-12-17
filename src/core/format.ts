const KB = 1024;
const MB = KB * 1024;

function oneDecimal(value: number): string {
  return value.toFixed(1);
}

/** Formats a byte rate as B/s, KB/s or MB/s (1024-based). */
export function formatRate(bytesPerSec: number): string {
  const rate = Math.max(0, bytesPerSec);
  if (rate < KB) return `${Math.round(rate)} B/s`;
  if (rate < MB) return `${oneDecimal(rate / KB)} KB/s`;
  return `${oneDecimal(rate / MB)} MB/s`;
}

/**
 * Fits text into a fixed column width, ending with an ellipsis when cut.
 * Iterates code points so emoji are not split in half.
 */
export function truncate(text: string, width: number): string {
  if (width <= 0) return '';
  const chars = Array.from(text);
  if (chars.length <= width) return text;
  if (width === 1) return '…';
  return chars.slice(0, width - 1).join('') + '…';
}

/** Truncates, then pads with spaces so columns line up. */
export function padColumn(text: string, width: number): string {
  const cut = truncate(text, width);
  return cut + ' '.repeat(Math.max(0, width - Array.from(cut).length));
}

/** Truncates, then right-aligns; used for numeric columns like PORT and RATE. */
export function padColumnStart(text: string, width: number): string {
  const cut = truncate(text, width);
  return ' '.repeat(Math.max(0, width - Array.from(cut).length)) + cut;
}

/**
 * Keeps both ends and cuts the middle ("fe80::1…3caf:1d98"). Used for hosts,
 * where the end (TLD, last IPv6 groups) is as informative as the start.
 */
export function truncateMiddle(text: string, width: number): string {
  if (width <= 0) return '';
  const chars = Array.from(text);
  if (chars.length <= width) return text;
  if (width <= 2) return truncate(text, width);
  const tail = Math.floor((width - 1) / 2);
  const head = width - 1 - tail;
  return chars.slice(0, head).join('') + '…' + chars.slice(chars.length - tail).join('');
}
