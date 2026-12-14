const BRAND = 'OTOQI';

export const UI_COPY = {
  wordmark: BRAND,
  noMatch: 'No match',
  // The tab names the screen first, so two tabs of the app tell themselves apart.
  documentTitle: (screen: string) => `${screen} · ${BRAND}`,
} as const;
