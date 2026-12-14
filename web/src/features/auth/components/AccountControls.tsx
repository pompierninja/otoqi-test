import { Button } from '../../../shared/ui/Button';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { AUTH_ERRORS, LOGOUT_COPY, ROLE_LABEL } from '../auth.copy';
import { useLogout } from '../hooks/useLogout';
import type { AccountControlsProps } from '../types/accountControlsProps';
import styles from './AccountControls.module.css';

export function AccountControls({ role }: AccountControlsProps) {
  const { mutate: logOut, isPending, isError } = useLogout();

  return (
    <div className={styles.controls}>
      {isError && <ErrorMessage>{AUTH_ERRORS.generic}</ErrorMessage>}
      <span className={styles.role}>{ROLE_LABEL[role]}</span>
      <Button
        type="button"
        variant={ButtonVariant.Outline}
        disabled={isPending}
        onClick={() => logOut()}
      >
        {LOGOUT_COPY.logOut}
      </Button>
    </div>
  );
}
