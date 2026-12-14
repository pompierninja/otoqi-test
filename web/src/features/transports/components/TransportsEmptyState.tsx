import { CaretLeftIcon, FunnelSimpleXIcon, TruckIcon } from '@phosphor-icons/react';
import { PAGINATION_COPY } from '../../../shared/pagination/pagination.copy';
import { Button } from '../../../shared/ui/Button';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ButtonVariant } from '../../../shared/ui/ui.constants';
import { TRANSPORTS_COPY } from '../transports.copy';
import type { TransportsEmptyStateProps } from '../types/transportsEmptyStateProps';

// A page past the first is empty only when its rows have left the filter since it was asked for:
// the way out is back.
export function TransportsEmptyState({
  pageIndex,
  filtered,
  onPrevious,
  onResetFilters,
}: TransportsEmptyStateProps) {
  if (pageIndex > 0) {
    return (
      <EmptyState
        icon={TruckIcon}
        message={TRANSPORTS_COPY.emptiedPage}
        action={
          <Button type="button" variant={ButtonVariant.Outline} onClick={onPrevious}>
            <CaretLeftIcon aria-hidden />
            {PAGINATION_COPY.previous}
          </Button>
        }
      />
    );
  }
  if (filtered) {
    return (
      <EmptyState
        icon={FunnelSimpleXIcon}
        message={TRANSPORTS_COPY.noMatch}
        action={
          <Button type="button" variant={ButtonVariant.Outline} onClick={onResetFilters}>
            {TRANSPORTS_COPY.resetFilters}
          </Button>
        }
      />
    );
  }
  return <EmptyState icon={TruckIcon} message={TRANSPORTS_COPY.empty} />;
}
