import { CaretDownIcon } from '@phosphor-icons/react';
import { useContext, type MouseEvent } from 'react';
import {
  ComboBox as AriaComboBox,
  Button,
  ComboBoxStateContext,
  Group,
  Input,
  Label,
  ListBox,
  Popover,
  type Key,
} from 'react-aria-components';
import type { ComboBoxProps } from '../types/comboBoxProps';
import styles from './ComboBox.module.css';
import { UI_COPY } from './ui.copy';

// A select you can type into: React Aria owns the roles, the keyboard and the announcements.
export function ComboBox({ label, icon, selectedKey, onSelectionChange, children }: ComboBoxProps) {
  // Emptying the field to type a new search is not a choice: the selection holds until one is made.
  function handleSelectionChange(key: Key | null): void {
    if (key !== null) {
      onSelectionChange(key);
    }
  }

  return (
    <AriaComboBox
      className={styles.field}
      selectedKey={selectedKey}
      onSelectionChange={handleSelectionChange}
      allowsEmptyCollection
    >
      <Label className={styles.label}>{label}</Label>
      <Group className={styles.control}>
        <span className={styles.icon}>{icon}</span>
        <SearchInput />
        <Button className={styles.trigger}>
          <CaretDownIcon aria-hidden />
        </Button>
      </Group>
      <Popover className={styles.popover}>
        <ListBox
          className={styles.listBox}
          renderEmptyState={() => <p className={styles.noMatch}>{UI_COPY.noMatch}</p>}
        >
          {children}
        </ListBox>
      </Popover>
    </AriaComboBox>
  );
}

// A click opens the whole list, as a select does, with the current text selected so typing
// replaces it; typing then narrows the list. Tabbing in opens nothing.
function SearchInput() {
  const state = useContext(ComboBoxStateContext);

  function handleClick(event: MouseEvent<HTMLInputElement>): void {
    event.currentTarget.select();
    state?.open(null, 'manual');
  }

  return <Input className={styles.input} onClick={handleClick} />;
}
