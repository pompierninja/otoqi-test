import { NavLink, Outlet } from 'react-router';
import { AccountControls } from '../features/auth/components/AccountControls';
import { Wordmark } from '../shared/ui/Wordmark';
import { AppPath } from './app.constants';
import { HOME_COPY, NAV_COPY } from './app.copy';
import styles from './AppShell.module.css';
import { FEATURES } from './features';
import type { AppShellProps } from './types/appShellProps';

const NAV_LINKS = [{ path: AppPath.Home, title: HOME_COPY.screen }, ...FEATURES];

export function AppShell({ role }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <header className={styles.topBar}>
        <div className={styles.start}>
          <Wordmark />
          <nav aria-label={NAV_COPY.label}>
            <ul className={styles.links}>
              {NAV_LINKS.map(({ path, title }) => (
                <li key={path}>
                  <NavLink to={path} className={styles.link}>
                    {title}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <AccountControls role={role} />
      </header>
      <Outlet />
    </div>
  );
}
