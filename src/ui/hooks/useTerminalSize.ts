import { useEffect, useState } from 'react';

export interface TerminalSize {
  columns: number;
  rows: number;
}

function readSize(): TerminalSize {
  // `|| ` on purpose: ptys and CI report 0 instead of undefined.
  return { columns: process.stdout.columns || 80, rows: process.stdout.rows || 24 };
}

/** Current terminal size; re-renders the UI when the window is resized. */
export function useTerminalSize(): TerminalSize {
  const [size, setSize] = useState(readSize);
  useEffect(() => {
    const onResize = () => setSize(readSize());
    process.stdout.on('resize', onResize);
    return () => {
      process.stdout.off('resize', onResize);
    };
  }, []);
  return size;
}
