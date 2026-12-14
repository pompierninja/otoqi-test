import { EnvelopeSimpleIcon, LockIcon } from '@phosphor-icons/react';
import { useState, type SubmitEvent } from 'react';
import { Button } from '../../../shared/ui/Button';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { TextField } from '../../../shared/ui/TextField';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { Wordmark } from '../../../shared/ui/Wordmark';
import { LOGIN_COPY } from '../auth.copy';
import { loginErrorMessage } from '../helpers/loginErrorMessage';
import { useLogin } from '../hooks/useLogin';
import styles from './LoginPage.module.css';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useLogin();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    login.mutate({ email, password });
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <Wordmark />
        <h1 className={styles.title}>
          {LOGIN_COPY.title} <strong className={styles.keyWord}>{LOGIN_COPY.titleKeyWord}</strong>
        </h1>
        <form className={styles.form} onSubmit={handleSubmit}>
          <TextField
            label={LOGIN_COPY.email}
            icon={EnvelopeSimpleIcon}
            type="email"
            autoComplete="username"
            placeholder={LOGIN_COPY.emailPlaceholder}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <TextField
            label={LOGIN_COPY.password}
            icon={LockIcon}
            type="password"
            autoComplete="current-password"
            placeholder={LOGIN_COPY.passwordPlaceholder}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button type="submit" variant={ButtonVariant.Primary} disabled={login.isPending}>
            {login.isPending ? LOGIN_COPY.submitting : LOGIN_COPY.submit}
          </Button>
          {login.error && <ErrorMessage>{loginErrorMessage(login.error)}</ErrorMessage>}
        </form>
      </div>
    </main>
  );
}
