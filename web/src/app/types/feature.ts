import type { Icon } from '@phosphor-icons/react';
import type { AppPath } from '../app.constants';

export interface Feature {
  path: AppPath;
  title: string;
  icon: Icon;
}
