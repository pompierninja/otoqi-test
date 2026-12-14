// A paged list's parameters, under the API's own names. A type, not an interface: a list's query
// built on it still lets Object.entries read its values' types.
export type PageQuery = {
  limit: number;
  // Undefined on the first page, which the API serves unasked.
  cursor?: string;
};
