import { useEffect, useRef, useState } from 'react';
import { COPY_FEEDBACK_MS, CopyState } from '../ui/ui.constants';

export function useCopyToClipboard() {
  const [state, setState] = useState(CopyState.Idle);
  const resetTimer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  async function copy(text: string): Promise<void> {
    window.clearTimeout(resetTimer.current);
    try {
      // The Clipboard API exists in secure contexts only: without it, this throws like a refusal.
      await navigator.clipboard.writeText(text);
      setState(CopyState.Copied);
    } catch {
      setState(CopyState.Failed);
    }
    resetTimer.current = window.setTimeout(() => setState(CopyState.Idle), COPY_FEEDBACK_MS);
  }

  return { copy, state };
}
