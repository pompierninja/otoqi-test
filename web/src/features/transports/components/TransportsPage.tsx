import { useState } from 'react';
import { Pagination } from '../../../shared/pagination/components/Pagination';
import { useCursorStack } from '../../../shared/pagination/hooks/useCursorStack';
import { PAGE_SIZE } from '../../../shared/pagination/pagination.constants';
import { Alert } from '../../../shared/ui/Alert';
import { Button } from '../../../shared/ui/Button';
import { Spinner } from '../../../shared/ui/Spinner';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { UI_COPY } from '../../../shared/ui/ui.copy';
import { VisuallyHidden } from '../../../shared/ui/VisuallyHidden';
import { isFiltered } from '../helpers/isFiltered';
import { useTransports } from '../hooks/useTransports';
import { DEFAULT_SORT, REFETCH_INTERVAL_SECONDS } from '../transports.constants';
import { TRANSPORTS_COPY } from '../transports.copy';
import type { Sort } from '../types/sort';
import type { TransportFilters } from '../types/transportFilters';
import { FilterBar } from './FilterBar';
import { TransportsEmptyState } from './TransportsEmptyState';
import styles from './TransportsPage.module.css';
import { TransportTable } from './TransportTable';

export function TransportsPage() {
  const [filters, setFilters] = useState<TransportFilters>({});
  const [sort, setSort] = useState<Sort>(DEFAULT_SORT);
  const { cursor, pageIndex, goToNext, goToPrevious, goToFirst } = useCursorStack();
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
    cursor,
  });
  const rowCount = page?.items.length;
  const showsTable = isPending || (rowCount !== undefined && rowCount > 0);

  function handleFiltersChange(next: TransportFilters): void {
    setFilters(next);
    goToFirst();
  }

  function handleResetFilters(): void {
    handleFiltersChange({});
  }

  function handleSortChange(next: Sort): void {
    setSort(next);
    goToFirst();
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
      {rowCount === 0 && (
        <TransportsEmptyState
          pageIndex={pageIndex}
          filtered={isFiltered(filters)}
          onPrevious={goToPrevious}
          onResetFilters={handleResetFilters}
        />
      )}
      {showsTable && (
        <>
          <TransportTable
            transports={page?.items}
            stale={isPlaceholderData}
            sort={sort}
            onSortChange={handleSortChange}
          />
          {/* Held from the first load, so the pages arriving move nothing. */}
          <div className={styles.footer}>
            {page && (
              <Pagination
                pageIndex={pageIndex}
                rowCount={page.items.length}
                total={page.total}
                // The page on screen may be the one before: its cursor would lead to it again.
                nextCursor={isPlaceholderData ? null : page.nextCursor}
                onPrevious={goToPrevious}
                onNext={goToNext}
              />
            )}
          </div>
        </>
      )}
    </main>
  );
}
