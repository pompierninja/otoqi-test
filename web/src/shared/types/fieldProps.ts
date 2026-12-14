import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

export interface FieldProps {
  label: string;
  icon: Icon;
  controlId: string;
  children: ReactNode;
}
