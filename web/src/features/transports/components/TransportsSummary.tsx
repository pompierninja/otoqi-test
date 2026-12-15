import { ArrowRightIcon } from '@phosphor-icons/react';
import { Link } from 'react-router';
import { Alert } from '../../../shared/ui/Alert';
import { listViewSearch } from '../helpers/listViewSearch';
import { useTransportCounts } from '../hooks/useTransportCounts';
import { AT_RISK_FILTERS, DEFAULT_SORT } from '../transports.constants';
import { TRANSPORTS_COPY } from '../transports.copy';
import { TransportStatus } from '../types/transportStatus';
import type { TransportsSummaryProps } from '../types/transportsSummaryProps';
import { StatusBadge } from './StatusBadge';
import styles from './TransportsSummary.module.css';

const AT_RISK_SEARCH = String(listViewSearch({ filters: AT_RISK_FILTERS, sort: DEFAULT_SORT }));

export function TransportsSummary({ path }: TransportsSummaryProps) {
  const { total, atRisk, isPending, isError } = useTransportCounts();

  return (
    <div className={styles.summary} aria-busy={isPending}>
      {isError ? (
        <Alert>{TRANSPORTS_COPY.countsError}</Alert>
      ) : (
        <p className={styles.total}>
          <span className={styles.figure}>{total}</span> {TRANSPORTS_COPY.inTotal}
        </p>
      )}
      <Link to={{ pathname: path, search: AT_RISK_SEARCH }} className={styles.atRisk}>
        <span className={styles.figure}>{atRisk}</span>{' '}
        <StatusBadge status={TransportStatus.AtRisk} />
        <ArrowRightIcon className={styles.arrow} aria-hidden />
      </Link>
    </div>
  );
}
