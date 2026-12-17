import { useEffect, useState } from 'react';

export interface TerminalSize {
  columns: number;
  rows: number;
}

/** Lets a burst of resize events (window dragging) settle into one redraw. */
const DEBOUNCE_MS = 50;

function readSize(): TerminalSize {
  // `|| ` on purpose: ptys and CI report 0 instead of undefined.
  return { columns: process.stdout.columns || 80, rows: process.stdout.rows || 24 };
}

/**
 * Current terminal size, debounced. `onBeforeResize` runs right before the
 * new size is applied so the caller can wipe the stale frame first.
 */
export function useTerminalSize(onBeforeResize?: () => void): TerminalSize {
  const [size, setSize] = useState(readSize);
  useEffect(() => {
    let timer: NodeJS.Timeout | undefined;
    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        onBeforeResize?.();
        setSize(readSize());
      }, DEBOUNCE_MS);
    };
    process.stdout.on('resize', onResize);
    return () => {
      clearTimeout(timer);
      process.stdout.off('resize', onResize);
    };
  }, [onBeforeResize]);
  return size;
}
