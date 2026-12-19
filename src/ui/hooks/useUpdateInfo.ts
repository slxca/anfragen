import { useEffect, useState } from 'react';
import type { UpdateInfo } from '../../core/version.js';

/** Resolves the background update check into state once it finishes. */
export function useUpdateInfo(check: Promise<UpdateInfo | null>): UpdateInfo | null {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  useEffect(() => {
    let active = true;
    void check.then((result) => {
      if (active) setInfo(result);
    });
    return () => {
      active = false;
    };
  }, [check]);
  return info;
}
