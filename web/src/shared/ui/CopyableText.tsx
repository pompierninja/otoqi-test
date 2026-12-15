import { CheckIcon, CopyIcon, type Icon, WarningCircleIcon } from '@phosphor-icons/react';
import { useCopyToClipboard } from '../hooks/useCopyToClipboard';
import type { CopyableTextProps } from '../types/copyableTextProps';
import styles from './CopyableText.module.css';
import { CopyState } from './ui.constants';
import { UI_COPY } from './ui.copy';
import { VisuallyHidden } from './VisuallyHidden';

const STATE_ICON: Record<CopyState, Icon> = {
  [CopyState.Idle]: CopyIcon,
  [CopyState.Copied]: CheckIcon,
  [CopyState.Failed]: WarningCircleIcon,
};

export function CopyableText({ text, label }: CopyableTextProps) {
  const { copy: copyText, state } = useCopyToClipboard();
  const StateIcon = STATE_ICON[state];

  return (
    <span className={styles.copyable}>
      {text}
      <button
        type="button"
        className={styles.button}
        data-state={state}
        aria-label={UI_COPY.copyAction(label, text)}
        onClick={() => void copyText(text)}
      >
        <StateIcon aria-hidden />
      </button>
      {/* A polite region, not a status role: the row keeps that one for its own confirmation. */}
      <VisuallyHidden>
        <span aria-live="polite">{UI_COPY.copyStatus[state]}</span>
      </VisuallyHidden>
    </span>
  );
}
