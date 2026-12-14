import type { ButtonProps } from '../types/buttonProps';
import styles from './Button.module.css';

export function Button({ variant, ...buttonProps }: ButtonProps) {
  return <button {...buttonProps} className={`${styles.button} ${styles[variant]}`} />;
}
