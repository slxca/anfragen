import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { useCallback, useEffect, useRef, useState } from 'react';
import { exportFileName, formatExport, toExportRows } from '../../core/export.js';
import type { SessionTotals } from '../../core/session-totals.js';
import type { Connection } from '../../types.js';

const TOAST_MS = 2000;

export interface ExportControls {
  /** Status message while it should be visible, else undefined. */
  toast: string | undefined;
  /** Writes the current filtered view to a timestamped JSON file in the working directory. */
  exportNow: () => void;
}

/** Quick export with a short-lived status message instead of a modal. */
export function useExport(visible: readonly Connection[], totals: SessionTotals): ExportControls {
  const [toast, setToast] = useState<string>();
  const timer = useRef<NodeJS.Timeout | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const exportNow = useCallback(() => {
    const now = new Date();
    const name = exportFileName(now, 'json');
    try {
      writeFileSync(join(process.cwd(), name), formatExport(toExportRows(visible, totals), 'json', now));
      setToast(`saved ${name}`);
    } catch (error) {
      setToast(`export failed: ${error instanceof Error ? error.message : String(error)}`);
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(undefined), TOAST_MS);
  }, [visible, totals]);

  return { toast, exportNow };
}
