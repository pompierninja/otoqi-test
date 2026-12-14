import { CaretLeftIcon, CaretRightIcon } from '@phosphor-icons/react';
import { Button } from '../../../shared/ui/Button';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { rangeLabel } from '../helpers/rangeLabel';
import { PAGINATION_COPY } from '../transports.copy';
import type { PaginationProps } from '../types/paginationProps';
import styles from './Pagination.module.css';

export function Pagination({
  pageIndex,
  rowCount,
  total,
  nextCursor,
  onPrevious,
  onNext,
}: PaginationProps) {
  function handleNext(): void {
    if (nextCursor !== null) {
      onNext(nextCursor);
    }
  }

  return (
    <nav className={styles.pagination} aria-label={PAGINATION_COPY.label}>
      <p className={styles.range}>{rangeLabel(pageIndex, rowCount, total)}</p>
      <Button
        type="button"
        variant={ButtonVariant.Outline}
        disabled={pageIndex === 0}
        onClick={onPrevious}
      >
        <CaretLeftIcon aria-hidden />
        {PAGINATION_COPY.previous}
      </Button>
      <Button
        type="button"
        variant={ButtonVariant.Outline}
        disabled={nextCursor === null}
        onClick={handleNext}
      >
        {PAGINATION_COPY.next}
        <CaretRightIcon aria-hidden />
      </Button>
    </nav>
  );
}
