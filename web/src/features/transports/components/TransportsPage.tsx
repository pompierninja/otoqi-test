import { useState } from 'react';
import { Button } from '../../../shared/ui/Button';
import { ErrorMessage } from '../../../shared/ui/ErrorMessage';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { useTransports } from '../hooks/useTransports';
import { DEFAULT_SORT, PAGE_SIZE } from '../transports.constants';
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

  function handleFiltersChange(next: TransportFilters): void {
    setFilters(next);
    setCursors([]);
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
      <h1 className={styles.title}>
        <strong className={styles.keyWord}>{TRANSPORTS_COPY.title}</strong>
        {page && ` ${page.total}`}
      </h1>
      <FilterBar filters={filters} onChange={handleFiltersChange} />
      {isError && (
        <div className={styles.failure}>
          <ErrorMessage>{TRANSPORTS_COPY.loadError}</ErrorMessage>
          <Button
            type="button"
            variant={ButtonVariant.Outline}
            disabled={isFetching}
            onClick={handleRetry}
          >
            {TRANSPORTS_COPY.retry}
          </Button>
        </div>
      )}
      {isPending && (
        <p role="status" className={styles.notice}>
          {TRANSPORTS_COPY.loading}
        </p>
      )}
      {page?.total === 0 && (
        <p role="status" className={styles.notice}>
          {TRANSPORTS_COPY.empty}
        </p>
      )}
      {page && page.total > 0 && (
        <>
          <TransportTable
            transports={page.transports}
            sort={sort}
            onSortChange={handleSortChange}
          />
          <Pagination
            pageIndex={cursors.length}
            total={page.total}
            // The page on screen may be the one before: its cursor would lead to it again.
            nextCursor={isPlaceholderData ? null : page.nextCursor}
            onPrevious={handlePrevious}
            onNext={handleNext}
          />
        </>
      )}
    </main>
  );
}
