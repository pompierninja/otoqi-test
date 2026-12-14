import type { ComponentProps } from 'react';
import type { FieldProps } from './fieldProps';

export type TextFieldProps = Omit<ComponentProps<'input'>, 'id' | 'className'> &
  Pick<FieldProps, 'label' | 'icon'>;
