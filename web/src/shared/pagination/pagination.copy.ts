export const PAGINATION_COPY = {
  label: 'Pages',
  previous: 'Previous',
  next: 'Next',
  range: (first: number, last: number, total: number) => `${first}–${last} of ${total}`,
} as const;
