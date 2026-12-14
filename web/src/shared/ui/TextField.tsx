import { useId } from 'react';
import type { TextFieldProps } from '../types/textFieldProps';
import { Field } from './Field';
import styles from './TextField.module.css';

export function TextField({ label, icon, ...inputProps }: TextFieldProps) {
  const id = useId();
  return (
    <Field label={label} icon={icon} controlId={id}>
      <input {...inputProps} id={id} className={styles.input} />
    </Field>
  );
}
