import type { Icon } from '@phosphor-icons/react';
import type { ComponentType } from 'react';
import type { AppPath } from '../app.constants';

export interface Feature {
  path: AppPath;
  title: string;
  icon: Icon;
  Summary: ComponentType<Pick<Feature, 'path'>>;
}
