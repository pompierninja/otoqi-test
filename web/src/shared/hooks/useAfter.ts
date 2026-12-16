import { useEffect, useState } from 'react';

/** Whether `delayMs` have passed since the component mounted: a wait that shows only once it is felt. */
export function useAfter(delayMs: number): boolean {
  const [passed, setPassed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setPassed(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  return passed;
}
