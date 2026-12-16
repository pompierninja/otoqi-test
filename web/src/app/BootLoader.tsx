import { useAfter } from '../shared/hooks/useAfter';
import { VisuallyHidden } from '../shared/ui/VisuallyHidden';
import { Wordmark } from '../shared/ui/Wordmark';
import { BOOT_COPY } from './app.copy';
import styles from './BootLoader.module.css';
import { JourneyMark } from './JourneyMark';

// Under this, the restore has answered before the wait is felt: the page stays blank, no flash.
const SHOW_AFTER_MS = 300;
// Past this, the wait is long enough to explain: a cold start takes seconds.
const EXPLAIN_AFTER_MS = 2000;

/** What a boot shows while the session restores, once the wait is felt: the journey, travelled. */
export function BootLoader() {
  const shown = useAfter(SHOW_AFTER_MS);
  const explained = useAfter(EXPLAIN_AFTER_MS);

  return (
    <main className={styles.page} data-shown={shown || undefined}>
      {shown && (
        <div className={styles.stage}>
          <JourneyMark />
          <Wordmark />
        </div>
      )}
      {/* Rendered from the start: a live region speaks when its content changes. */}
      <p role="status" className={styles.status}>
        {explained ? (
          <span className={styles.explanation}>{BOOT_COPY.slowStart}</span>
        ) : (
          shown && <VisuallyHidden>{BOOT_COPY.loading}</VisuallyHidden>
        )}
      </p>
    </main>
  );
}
