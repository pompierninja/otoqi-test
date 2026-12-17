// Each value is a class of Button.module.css.
export enum ButtonVariant {
  Primary = 'primary',
  Dark = 'dark',
  Outline = 'outline',
}

// Each value is a data-tone of Alert.module.css.
export enum AlertTone {
  Error = 'error',
  Info = 'info',
}

// Each value is a data-state of CopyableText.module.css.
export enum CopyState {
  Idle = 'idle',
  Copied = 'copied',
  Failed = 'failed',
}

// Long enough to read the check, short enough that a second copy starts from rest.
export const COPY_FEEDBACK_MS = 1_500;

// A pause in the typing, not the gap between two keys: one search per pause, never one per key.
export const SEARCH_DEBOUNCE_MS = 300;
