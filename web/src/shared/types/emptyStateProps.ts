import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

export interface EmptyStateProps {
  icon: Icon;
  message: string;
  // The way out, when there is one: "Reset filters".
  action?: ReactNode;
}
