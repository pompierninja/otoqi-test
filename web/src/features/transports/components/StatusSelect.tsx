import { CaretDownIcon } from '@phosphor-icons/react';
import type { ChangeEvent } from 'react';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { findOption } from '../helpers/findOption';
import { statusUpdateErrorMessage } from '../helpers/statusUpdateErrorMessage';
import { useUpdateTransportStatus } from '../hooks/useUpdateTransportStatus';
import { STATUS_TONE, TRANSPORT_STATUSES } from '../transports.constants';
import { STATUS_LABEL, TRANSPORTS_COPY } from '../transports.copy';
import type { StatusSelectProps } from '../types/statusSelectProps';
import styles from './StatusSelect.module.css';

export function StatusSelect({ transport }: StatusSelectProps) {
  const { mutate: updateStatus, isPending, variables, error } = useUpdateTransportStatus();
  // While saving, the select shows the status asked for; otherwise, the server's.
  const status = isPending ? variables.status : transport.status;

  function handleChange(event: ChangeEvent<HTMLSelectElement>): void {
    const next = findOption(TRANSPORT_STATUSES, event.target.value);
    if (next) {
      updateStatus({ id: transport.id, status: next });
    }
  }

  return (
    <div className={styles.cell}>
      <span className={styles.control} data-tone={STATUS_TONE[status]}>
        <select
          aria-label={TRANSPORTS_COPY.statusOf(transport.id)}
          className={styles.select}
          value={status}
          disabled={isPending}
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
      {error && <ErrorMessage>{statusUpdateErrorMessage(error)}</ErrorMessage>}
    </div>
  );
}
