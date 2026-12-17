import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react';
import { useEffect, useEffectEvent, useState } from 'react';
import { SearchField as AriaSearchField, Button, Input, Label } from 'react-aria-components';
import type { SearchFieldProps } from '../types/searchFieldProps';
import styles from './SearchField.module.css';
import { SEARCH_DEBOUNCE_MS } from './ui.constants';
import { UI_COPY } from './ui.copy';

export function SearchField({ label, placeholder, value, onSearch, maxLength }: SearchFieldProps) {
  const [text, setText] = useState(value);
  const [followedValue, setFollowedValue] = useState(value);
  // Called by the timer, it reads the props of the moment: a filter changed meanwhile is kept.
  const searchTyped = useEffectEvent(onSearch);

  // Follows a search set elsewhere without a remount; its own search leaves a typed space alone.
  if (value !== followedValue) {
    setFollowedValue(value);
    if (text.trim() !== value) {
      setText(value);
    }
  }

  useEffect(() => {
    if (text.trim() === value) {
      return;
    }
    const timer = window.setTimeout(() => searchTyped(text), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [text, value]);

  function handleClear(): void {
    onSearch('');
  }

  return (
    <AriaSearchField
      className={styles.field}
      value={text}
      onChange={setText}
      onSubmit={onSearch}
      onClear={handleClear}
    >
      <Label className={styles.label}>{label}</Label>
      <div className={styles.control}>
        <MagnifyingGlassIcon className={styles.icon} aria-hidden />
        <Input
          className={styles.input}
          placeholder={placeholder}
          maxLength={maxLength}
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
        />
        <Button className={styles.clear} aria-label={UI_COPY.clearSearch}>
          <XIcon aria-hidden />
        </Button>
      </div>
    </AriaSearchField>
  );
}
