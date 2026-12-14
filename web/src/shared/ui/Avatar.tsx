import { initials } from '../helpers/initials';
import type { AvatarProps } from '../types/avatarProps';
import styles from './Avatar.module.css';

// Drawn here, never fetched: no picture service learns who is listed. The name is written beside
// it, so the avatar says nothing itself.
export function Avatar({ name }: AvatarProps) {
  return (
    <span className={styles.avatar} aria-hidden>
      {initials(name)}
    </span>
  );
}
