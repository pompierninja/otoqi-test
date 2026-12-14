import { Tone } from './types/tone';
import type { TransportQuery } from './types/transportQuery';
import { TransportStatus } from './types/transportStatus';

// en-GB names a European zone by its abbreviation (CEST), where en-US writes GMT+2.
export const APP_LOCALE = 'en-GB';

export const STATUS_TONE: Record<TransportStatus, Tone> = {
  [TransportStatus.Start]: Tone.Neutral,
  [TransportStatus.InGoing]: Tone.Info,
  [TransportStatus.Finish]: Tone.Success,
  [TransportStatus.AtRisk]: Tone.Danger,
};

export const PAGE_SIZE = 50;
export const CURSOR_PARAM = 'cursor' satisfies keyof TransportQuery;
export const TOTAL_COUNT_HEADER = 'X-Total-Count';
export const INVALID_TOTAL_COUNT_MESSAGE = `No valid ${TOTAL_COUNT_HEADER} header`;
