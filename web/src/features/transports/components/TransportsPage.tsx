import { FunnelSimpleXIcon, TruckIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { Alert } from '../../../shared/ui/Alert';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { Spinner } from '../../../shared/ui/Spinner';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { UI_COPY } from '../../../shared/ui/ui.copy';
import { VisuallyHidden } from '../../../shared/ui/VisuallyHidden';
import { isFiltered } from '../helpers/isFiltered';
import { useTransports } from '../hooks/useTransports';
import { DEFAULT_SORT, PAGE_SIZE, REFETCH_INTERVAL_SECONDS } from '../transports.constants';
import { TRANSPORTS_COPY } from '../transports.copy';
import type { Sort } from '../types/sort';
import type { TransportFilters } from '../types/transportFilters';
import { FilterBar } from './FilterBar';
import { Pagination } from './Pagination';
import styles from './TransportsPage.module.css';
import { TransportTable } from './TransportTable';

export function TransportsPage() {
  const [filters, setFilters] = useState<TransportFilters>({});
  const [sort, setSort] = useState<Sort>(DEFAULT_SORT);
  // A keyset cursor only leads forward: the cursors of the pages visited lead back.
  const [cursors, setCursors] = useState<readonly string[]>([]);
  const {
    data: page,
    isPending,
    isError,
    isFetching,
    isPlaceholderData,
    refetch,
  } = useTransports({
    ...filters,
    sort: sort.key,
    order: sort.order,
    limit: PAGE_SIZE,
    cursor: cursors.at(-1),
  });
  const showsTable = isPending || (page !== undefined && page.total > 0);

  function handleFiltersChange(next: TransportFilters): void {
    setFilters(next);
    setCursors([]);
  }

  function handleResetFilters(): void {
    handleFiltersChange({});
  }

  function handleSortChange(next: Sort): void {
    setSort(next);
    setCursors([]);
  }

  function handlePrevious(): void {
    setCursors(cursors.slice(0, -1));
  }

  function handleNext(cursor: string): void {
    setCursors([...cursors, cursor]);
  }

  function handleRetry(): void {
    void refetch();
  }

  return (
    <main className={styles.page}>
      <title>{UI_COPY.documentTitle(TRANSPORTS_COPY.title)}</title>
      <header className={styles.header}>
        <div className={styles.heading}>
          <h1 className={styles.title}>
            <strong className={styles.keyWord}>{TRANSPORTS_COPY.title}</strong>
            {page && ` ${page.total}`}
          </h1>
          <p className={styles.description}>
            {TRANSPORTS_COPY.description(REFETCH_INTERVAL_SECONDS)}
          </p>
        </div>
        <FilterBar filters={filters} onChange={handleFiltersChange} />
      </header>
      {isError && (
        <Alert
          action={
            <Button
              type="button"
              variant={ButtonVariant.Outline}
              disabled={isFetching}
              aria-busy={isFetching}
              onClick={handleRetry}
            >
              {isFetching && <Spinner />}
              {isFetching ? TRANSPORTS_COPY.retrying : TRANSPORTS_COPY.retry}
            </Button>
          }
        >
          {TRANSPORTS_COPY.loadError}
        </Alert>
      )}
      {isPending && (
        <VisuallyHidden>
          <span role="status">{TRANSPORTS_COPY.loading}</span>
        </VisuallyHidden>
      )}
      {page?.total === 0 &&
        (isFiltered(filters) ? (
          <EmptyState
            icon={FunnelSimpleXIcon}
            message={TRANSPORTS_COPY.noMatch}
            action={
              <Button type="button" variant={ButtonVariant.Outline} onClick={handleResetFilters}>
                {TRANSPORTS_COPY.resetFilters}
              </Button>
            }
          />
        ) : (
          <EmptyState icon={TruckIcon} message={TRANSPORTS_COPY.empty} />
        ))}
      {showsTable && (
        <>
          <TransportTable
            transports={page?.transports}
            stale={isPlaceholderData}
            sort={sort}
            onSortChange={handleSortChange}
          />
          {/* Held from the first load, so the pages arriving move nothing. */}
          <div className={styles.footer}>
            {page && (
              <Pagination
                pageIndex={cursors.length}
                total={page.total}
                // The page on screen may be the one before: its cursor would lead to it again.
                nextCursor={isPlaceholderData ? null : page.nextCursor}
                onPrevious={handlePrevious}
                onNext={handleNext}
              />
            )}
          </div>
        </>
      )}
    </main>
  );
}
