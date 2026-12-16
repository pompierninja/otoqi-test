import { EnvelopeSimpleIcon, LockIcon } from '@phosphor-icons/react';
import { useRef, useState, type SubmitEvent } from 'react';
import { Alert } from '../../../shared/ui/Alert';
import { Button } from '../../../shared/ui/Button';
import { Spinner } from '../../../shared/ui/Spinner';
import { TextField } from '../../../shared/ui/TextField';
import { AlertTone, ButtonVariant } from '../../../shared/ui/ui.constants';
import { UI_COPY } from '../../../shared/ui/ui.copy';
import { Wordmark } from '../../../shared/ui/Wordmark';
import { LOGIN_COPY, LOGIN_FAILURE_MESSAGE } from '../auth.copy';
import { loginFailureOf } from '../helpers/loginFailureOf';
import { useLogin } from '../hooks/useLogin';
import { useSignOutReason } from '../session/sessionStore';
import { LoginFailure } from '../types/loginFailure';
import { SignOutReason } from '../types/signOutReason';
import styles from './LoginPage.module.css';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const emailRef = useRef<HTMLInputElement>(null);
  const sessionEnded = useSignOutReason() === SignOutReason.SessionEnded;
  const { mutate: logIn, isPending, error } = useLogin();
  const failure = error && loginFailureOf(error);
  const credentialsRejected = failure === LoginFailure.InvalidCredentials;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    // A failed sign-in starts again from the first field.
    logIn({ email, password }, { onError: () => emailRef.current?.focus() });
  }

  return (
    <main className={styles.page}>
      <title>{UI_COPY.documentTitle(LOGIN_COPY.screen)}</title>
      <div className={styles.card}>
        <Wordmark />
        <div className={styles.heading}>
          <h1 className={styles.title}>
            {LOGIN_COPY.title} <strong className={styles.keyWord}>{LOGIN_COPY.titleKeyWord}</strong>
          </h1>
          <p className={styles.productLine}>{LOGIN_COPY.productLine}</p>
        </div>
        {sessionEnded && !failure && <Alert tone={AlertTone.Info}>{LOGIN_COPY.sessionEnded}</Alert>}
        <form className={styles.form} onSubmit={handleSubmit}>
          <TextField
            ref={emailRef}
            // The page has one task, so the cursor waits where it starts.
            autoFocus
            label={LOGIN_COPY.email}
            icon={EnvelopeSimpleIcon}
            type="email"
            autoComplete="username"
            placeholder={LOGIN_COPY.emailPlaceholder}
            required
            aria-invalid={credentialsRejected}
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
            aria-invalid={credentialsRejected}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button
            type="submit"
            variant={ButtonVariant.Primary}
            disabled={isPending}
            aria-busy={isPending}
          >
            {isPending && <Spinner />}
            {isPending ? LOGIN_COPY.submitting : LOGIN_COPY.submit}
          </Button>
          {failure && <Alert>{LOGIN_FAILURE_MESSAGE[failure]}</Alert>}
        </form>
      </div>
    </main>
  );
}
