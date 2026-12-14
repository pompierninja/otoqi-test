import { SignOutIcon, UserCircleIcon } from '@phosphor-icons/react';
import { Alert } from '../../../shared/ui/Alert';
import { Button } from '../../../shared/ui/Button';
import { Spinner } from '../../../shared/ui/Spinner';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { AUTH_ERRORS, LOGOUT_COPY, ROLE_LABEL } from '../auth.copy';
import { useLogout } from '../hooks/useLogout';
import type { AccountControlsProps } from '../types/accountControlsProps';
import styles from './AccountControls.module.css';

export function AccountControls({ role }: AccountControlsProps) {
  const { mutate: logOut, isPending, isError } = useLogout();

  return (
    <div className={styles.controls}>
      {isError && <Alert>{AUTH_ERRORS.generic}</Alert>}
      <span className={styles.role}>
        <UserCircleIcon className={styles.roleIcon} aria-hidden />
        {ROLE_LABEL[role]}
      </span>
      <Button
        type="button"
        variant={ButtonVariant.Outline}
        disabled={isPending}
        aria-busy={isPending}
        onClick={() => logOut()}
      >
        {isPending ? <Spinner /> : <SignOutIcon aria-hidden />}
        {isPending ? LOGOUT_COPY.loggingOut : LOGOUT_COPY.logOut}
      </Button>
    </div>
  );
}
