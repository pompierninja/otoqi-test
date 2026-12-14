import type { ComponentProps } from 'react';
import type { ButtonVariant } from '../ui/ui.constants';

export type ButtonProps = Omit<ComponentProps<'button'>, 'className'> & {
  variant: ButtonVariant;
};
