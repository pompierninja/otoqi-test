import { EnvelopeSimpleIcon, GlobeHemisphereWestIcon, LockIcon } from '@phosphor-icons/react';
import { Button } from '../shared/ui/Button';
import { Select } from '../shared/ui/Select';
import { TextField } from '../shared/ui/TextField';
import { ButtonVariant } from '../shared/ui/ui.constants';
import { APP_COPY, DEMO_COUNTRIES } from './app.copy';
import styles from './App.module.css';

export function App() {
  return (
    <main className={styles.page}>
      <p className={styles.wordmark}>{APP_COPY.wordmark}</p>
      <header className={styles.header}>
        <h1 className={styles.title}>
          {APP_COPY.title} <strong className={styles.keyWord}>{APP_COPY.titleKeyWord}</strong>
        </h1>
        <p className={styles.lead}>{APP_COPY.lead}</p>
      </header>
      <section className={styles.section}>
        <h2 className={styles.heading}>{APP_COPY.buttons}</h2>
        <div className={styles.buttons}>
          <Button variant={ButtonVariant.Primary}>{APP_COPY.primary}</Button>
          <Button variant={ButtonVariant.Dark}>{APP_COPY.dark}</Button>
          <Button variant={ButtonVariant.Outline}>{APP_COPY.outline}</Button>
          <Button variant={ButtonVariant.Primary} disabled>
            {APP_COPY.disabled}
          </Button>
        </div>
      </section>
      <section className={styles.section}>
        <h2 className={styles.heading}>{APP_COPY.fields}</h2>
        <TextField
          label={APP_COPY.email}
          icon={EnvelopeSimpleIcon}
          type="email"
          placeholder={APP_COPY.emailPlaceholder}
        />
        <TextField
          label={APP_COPY.password}
          icon={LockIcon}
          type="password"
          placeholder={APP_COPY.passwordPlaceholder}
        />
        <Select label={APP_COPY.country} icon={GlobeHemisphereWestIcon}>
          <option value="">{APP_COPY.allCountries}</option>
          {DEMO_COUNTRIES.map((country) => (
            <option key={country}>{country}</option>
          ))}
        </Select>
      </section>
    </main>
  );
}
