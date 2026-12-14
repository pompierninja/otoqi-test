import type { ComponentProps } from 'react';
import type { FieldProps } from './fieldProps';

export type SelectProps = Omit<ComponentProps<'select'>, 'id' | 'className'> &
  Pick<FieldProps, 'label' | 'icon'>;
