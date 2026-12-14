import type { ReactNode } from 'react';

export interface ComboBoxItemProps {
  id: string;
  // What typing matches, and what the field shows once the item is chosen.
  textValue: string;
  children: ReactNode;
}
