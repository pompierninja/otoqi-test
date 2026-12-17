import { CopyState } from './ui.constants';

const BRAND = 'OTOQI';

export const UI_COPY = {
  wordmark: BRAND,
  noMatch: 'No match',
  clearSearch: 'Clear search',
  // The tab names the screen first, so two tabs of the app tell themselves apart.
  documentTitle: (screen: string) => `${screen} · ${BRAND}`,
  copyAction: (label: string, text: string) => `Copy ${label} ${text}`,
  copyStatus: {
    [CopyState.Idle]: '',
    [CopyState.Copied]: 'Copied',
    [CopyState.Failed]: 'Could not copy',
  },
} as const;
