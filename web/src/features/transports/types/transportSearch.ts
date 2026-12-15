import type { PageQuery } from '../../../shared/pagination/types/pageQuery';
import type { TransportQuery } from './transportQuery';

export type TransportSearch = Omit<TransportQuery, keyof PageQuery>;
