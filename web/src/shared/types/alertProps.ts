import type { ReactNode } from 'react';
import type { AlertTone } from '../ui/ui.constants';

export interface AlertProps {
  // An error unless said otherwise.
  tone?: AlertTone;
  // What the reader can do about it, such as a Retry button.
  action?: ReactNode;
  children: ReactNode;
}
