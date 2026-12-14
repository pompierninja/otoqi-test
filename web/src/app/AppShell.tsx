import { AccountControls } from '../features/auth/components/AccountControls';
import { TransportsPage } from '../features/transports/components/TransportsPage';
import { Wordmark } from '../shared/ui/Wordmark';
import styles from './AppShell.module.css';
import type { AppShellProps } from './types/appShellProps';

export function AppShell({ role }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <header className={styles.topBar}>
        <Wordmark />
        <AccountControls role={role} />
      </header>
      <TransportsPage />
    </div>
  );
}
