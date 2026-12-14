import type { MouseEvent } from 'react';
import type { ButtonProps } from '../types/buttonProps';
import styles from './Button.module.css';

// Disabled, it stays focusable and says so: a button that disables itself on its own press, as
// one that waits does, would otherwise drop the keyboard focus to the page.
export function Button({ variant, disabled, onClick, ...buttonProps }: ButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>): void {
    if (disabled) {
      // Also stops a submit button from sending its form, Enter in a field included.
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...buttonProps}
      aria-disabled={disabled}
      className={`${styles.button} ${styles[variant]}`}
      onClick={handleClick}
    />
  );
}
