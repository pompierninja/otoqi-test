import { TruckIcon } from '@phosphor-icons/react';
import { TRANSPORTS_COPY } from '../features/transports/transports.copy';
import { AppPath } from './app.constants';
import type { Feature } from './types/feature';

export const FEATURES: readonly Feature[] = [
  { path: AppPath.Transports, title: TRANSPORTS_COPY.title, icon: TruckIcon },
];
