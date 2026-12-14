import type { ReactNode } from 'react';
import type { Key } from 'react-aria-components';

export interface ComboBoxProps {
  label: string;
  // Drawn at the start of the field, as TextField draws its icon: what the choice stands for.
  icon: ReactNode;
  selectedKey: Key;
  onSelectionChange: (key: Key) => void;
  // ComboBoxItems only: React Aria builds the list, its filtering and its keys from them.
  children: ReactNode;
}
