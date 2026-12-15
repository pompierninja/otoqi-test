import { ArrowRightIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { UI_COPY } from '../shared/ui/ui.copy';
import { HOME_COPY } from './app.copy';
import { FEATURES } from './features';
import styles from './HomePage.module.css';

export function HomePage() {
  return (
    <main className={styles.page}>
      <title>{UI_COPY.documentTitle(HOME_COPY.screen)}</title>
      <div className={styles.heading}>
        <h1 className={styles.title}>
          {HOME_COPY.title} <strong className={styles.keyWord}>{HOME_COPY.titleKeyWord}</strong>
        </h1>
        <p className={styles.description}>{HOME_COPY.description}</p>
      </div>
      <ul className={styles.tiles}>
        {FEATURES.map(({ path, title, icon: Icon, Summary }) => (
          <li key={path} className={styles.tile}>
            <h2 className={styles.tileTitle}>
              <Link to={path} className={styles.tileLink}>
                <Icon className={styles.icon} aria-hidden />
                {title}
                <ArrowRightIcon className={styles.arrow} aria-hidden />
              </Link>
            </h2>
            <Summary path={path} />
          </li>
        ))}
      </ul>
    </main>
  );
}
