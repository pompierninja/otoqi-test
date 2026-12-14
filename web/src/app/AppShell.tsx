import { AccountControls } from '../features/auth/components/AccountControls';
import { Wordmark } from '../shared/ui/Wordmark';
import styles from './AppShell.module.css';

export function AppShell() {
  return (
    <>
      <header className={styles.topBar}>
        <Wordmark />
        <AccountControls />
      </header>
      {/* The transport list arrives here with block 9. */}
      <main />
    </>
  );
}
