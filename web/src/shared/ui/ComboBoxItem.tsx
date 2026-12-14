import { CheckIcon } from '@phosphor-icons/react';
import { ListBoxItem } from 'react-aria-components';
import type { ComboBoxItemProps } from '../types/comboBoxItemProps';
import styles from './ComboBoxItem.module.css';

export function ComboBoxItem({ id, textValue, children }: ComboBoxItemProps) {
  return (
    <ListBoxItem id={id} textValue={textValue} className={styles.item}>
      {({ isSelected }) => (
        <>
          {children}
          {isSelected && <CheckIcon className={styles.check} aria-hidden />}
        </>
      )}
    </ListBoxItem>
  );
}
