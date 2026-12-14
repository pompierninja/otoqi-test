import { Button } from '../../../shared/ui/Button';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { AUTH_ERRORS, LOGOUT_COPY, ROLE_LABEL } from '../auth.copy';
import { useLogout } from '../hooks/useLogout';
import { useSession } from '../session/sessionStore';
import styles from './AccountControls.module.css';

export function AccountControls() {
  const role = useSession()?.role;
  const logout = useLogout();

  return (
    <div className={styles.controls}>
      {logout.isError && <ErrorMessage>{AUTH_ERRORS.generic}</ErrorMessage>}
      {role && <span className={styles.role}>{ROLE_LABEL[role]}</span>}
      <Button
        type="button"
        variant={ButtonVariant.Outline}
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        {LOGOUT_COPY.logOut}
      </Button>
    </div>
  );
}
