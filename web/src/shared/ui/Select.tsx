import { CaretDownIcon } from '@phosphor-icons/react';
import { useId } from 'react';
import type { SelectProps } from '../types/selectProps';
import { Field } from './Field';
import styles from './Select.module.css';

export function Select({ label, icon, ...selectProps }: SelectProps) {
  const id = useId();
  return (
    <Field label={label} icon={icon} controlId={id}>
      <select {...selectProps} id={id} className={styles.select} />
      <CaretDownIcon className={styles.caret} aria-hidden />
    </Field>
  );
}
