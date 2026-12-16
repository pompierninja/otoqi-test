import { Alert } from '../shared/ui/Alert';
import { Button } from '../shared/ui/Button';
import { Spinner } from '../shared/ui/Spinner';
import { ButtonVariant } from '../shared/ui/ui.constants';
import { UI_COPY } from '../shared/ui/ui.copy';
import { Wordmark } from '../shared/ui/Wordmark';
import { BOOT_COPY } from './app.copy';
import styles from './ServiceUnavailable.module.css';
import type { ServiceUnavailableProps } from './types/serviceUnavailableProps';

// Stays on screen while it retries, so the focus stays on Retry and the wait is said there.
export function ServiceUnavailable({ retrying, onRetry }: ServiceUnavailableProps) {
  return (
    <main className={styles.page}>
      <title>{UI_COPY.documentTitle(BOOT_COPY.screen)}</title>
      <div className={styles.content}>
        <Wordmark />
        <h1 className={styles.title}>
          {BOOT_COPY.title} <strong className={styles.keyWord}>{BOOT_COPY.titleKeyWord}</strong>
        </h1>
        <Alert
          action={
            <Button
              type="button"
              variant={ButtonVariant.Outline}
              disabled={retrying}
              aria-busy={retrying}
              onClick={onRetry}
            >
              {retrying && <Spinner />}
              {retrying ? BOOT_COPY.retrying : BOOT_COPY.retry}
            </Button>
          }
        >
          {BOOT_COPY.unavailable}
        </Alert>
      </div>
    </main>
  );
}
