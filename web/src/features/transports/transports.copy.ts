export const PAGINATION_COPY = {
  range: (first: number, last: number, total: number) => `${first}–${last} of ${total}`,
} as const;

export const STATUS_UPDATE_ERRORS = {
  forbidden: 'Only an admin can change a status.',
  notFound: 'This transport no longer exists.',
  generic: 'The status was not saved. Please try again.',
} as const;
