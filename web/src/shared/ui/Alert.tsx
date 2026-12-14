import { InfoIcon, WarningCircleIcon, type Icon } from '@phosphor-icons/react';
import type { AlertProps } from '../types/alertProps';
import styles from './Alert.module.css';
import { AlertTone } from './ui.constants';

const TONE_ICON: Record<AlertTone, Icon> = {
  [AlertTone.Error]: WarningCircleIcon,
  [AlertTone.Info]: InfoIcon,
};

// The message alone is the alert, so its action is not read out with it.
export function Alert({ tone = AlertTone.Error, action, children }: AlertProps) {
  const ToneIcon = TONE_ICON[tone];
  return (
    <div className={styles.alert} data-tone={tone}>
      <div className={styles.body}>
        <ToneIcon className={styles.icon} aria-hidden />
        <p role="alert">{children}</p>
      </div>
      {action}
    </div>
  );
}
