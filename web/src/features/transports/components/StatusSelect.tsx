import { CaretDownIcon, CheckIcon } from '@phosphor-icons/react';
import type { ChangeEvent } from 'react';
import { Alert } from '../../../shared/ui/Alert';
import { Spinner } from '../../../shared/ui/Spinner';
import { VisuallyHidden } from '../../../shared/ui/VisuallyHidden';
import { findOption } from '../helpers/findOption';
import { statusUpdateErrorMessage } from '../helpers/statusUpdateErrorMessage';
import { useUpdateTransportStatus } from '../hooks/useUpdateTransportStatus';
import { STATUS_TONE, TRANSPORT_STATUSES } from '../transports.constants';
import { STATUS_LABEL, TRANSPORTS_COPY } from '../transports.copy';
import type { StatusSelectProps } from '../types/statusSelectProps';
import styles from './StatusSelect.module.css';

export function StatusSelect({ transport }: StatusSelectProps) {
  const {
    mutate: updateStatus,
    isPending,
    isSuccess,
    variables,
    error,
  } = useUpdateTransportStatus();
  // While saving, the select shows the status asked for; otherwise, the server's.
  const status = isPending ? variables.status : transport.status;

  function handleChange(event: ChangeEvent<HTMLSelectElement>): void {
    if (isPending) {
      return;
    }
    const next = findOption(TRANSPORT_STATUSES, event.target.value);
    if (next) {
      updateStatus({ id: transport.id, status: next });
    }
  }

  return (
    <div className={styles.cell}>
      <div className={styles.field}>
        <span className={styles.control} data-tone={STATUS_TONE[status]}>
          <select
            aria-label={TRANSPORTS_COPY.statusOf(transport.id)}
            className={styles.select}
            value={status}
            // Focusable while it saves, as Button is when disabled: the focus stays on the row.
            aria-disabled={isPending}
            onChange={handleChange}
          >
            {TRANSPORT_STATUSES.map((option) => (
              <option key={option} value={option}>
                {STATUS_LABEL[option]}
              </option>
            ))}
          </select>
          <CaretDownIcon className={styles.caret} aria-hidden />
        </span>
        {/* Rendered before it has anything to say: a live region speaks when its content changes.
            Once saved, it also marks its row, which lights up briefly. */}
        <span role="status" className={styles.feedback} data-saved={isSuccess || undefined}>
          {isPending && <Spinner />}
          {isSuccess && (
            <>
              <CheckIcon className={styles.check} aria-hidden />
              <VisuallyHidden>
                {TRANSPORTS_COPY.statusSaved(transport.id, STATUS_LABEL[variables.status])}
              </VisuallyHidden>
            </>
          )}
        </span>
      </div>
      {error && (
        <div className={styles.failure}>
          <Alert>{statusUpdateErrorMessage(error)}</Alert>
        </div>
      )}
    </div>
  );
}
