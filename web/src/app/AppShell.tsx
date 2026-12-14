import { AccountControls } from '../features/auth/components/AccountControls';
import { Wordmark } from '../shared/ui/Wordmark';
import styles from './AppShell.module.css';
import type { AppShellProps } from './types/appShellProps';

export function AppShell({ role }: AppShellProps) {
  return (
    <>
      <header className={styles.topBar}>
        <Wordmark />
        <AccountControls role={role} />
      </header>
      {/* The transport list arrives here with block 9. */}
      <main />
    </>
  );
}
