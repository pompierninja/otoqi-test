import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http as mockHttp } from 'msw';
import type { Location } from 'react-router';
import { describe, expect, it } from 'vitest';
import { toSearchParams } from '../features/transports/helpers/toSearchParams';
import { AT_RISK_FILTERS, TRANSPORTS_PATH } from '../features/transports/transports.constants';
import { STATUS_LABEL, TRANSPORTS_COPY } from '../features/transports/transports.copy';
import { TransportStatus } from '../features/transports/types/transportStatus';
import { API_BASE, HttpStatus } from '../shared/api/api.constants';
import { MIN_PAGE_SIZE, TOTAL_COUNT_HEADER } from '../shared/pagination/pagination.constants';
import { emptyResponse } from '../test/emptyResponse';
import { renderWithProviders } from '../test/renderWithProviders';
import { server } from '../test/server';
import { VIEWER_SESSION } from '../test/sessions';
import { AppPath } from './app.constants';
import { HOME_COPY } from './app.copy';
import { HomePage } from './HomePage';

const TRANSPORTS_URL = `${API_BASE}${TRANSPORTS_PATH}`;
const TOTAL = 230;
const AT_RISK = 12;
const COUNT_QUERY = { limit: String(MIN_PAGE_SIZE) };
const AT_RISK_LABEL = STATUS_LABEL[TransportStatus.AtRisk];

function serveCounts(): Record<string, string>[] {
  const sentQueries: Record<string, string>[] = [];
  server.use(
    mockHttp.get(TRANSPORTS_URL, ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams);
      sentQueries.push(query);
      const total = query.status === undefined ? TOTAL : AT_RISK;
      return HttpResponse.json([], { headers: { [TOTAL_COUNT_HEADER]: String(total) } });
    }),
  );
  return sentQueries;
}

function urlOf({ pathname, search }: Location): string {
  return `${pathname}${search}`;
}

function renderHome() {
  return renderWithProviders(<HomePage />, { session: VIEWER_SESSION, url: AppPath.Home });
}

describe('HomePage', () => {
  it('greets in the house style', async () => {
    serveCounts();
    renderHome();

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: `${HOME_COPY.title} ${HOME_COPY.titleKeyWord}`,
      }),
    ).toBeVisible();
  });

  it('counts the transports and those at risk, each with one row asked of the API', async () => {
    const sentQueries = serveCounts();
    renderHome();

    expect(await screen.findByRole('link', { name: `${AT_RISK} ${AT_RISK_LABEL}` })).toBeVisible();
    expect(screen.getByText(String(TOTAL))).toBeVisible();
    expect(sentQueries).toHaveLength(2);
    expect(sentQueries).toEqual(
      expect.arrayContaining([COUNT_QUERY, { ...COUNT_QUERY, status: TransportStatus.AtRisk }]),
    );
  });

  it('leads to the list, and to the list filtered by the transports at risk', async () => {
    serveCounts();
    const user = userEvent.setup();
    const { router } = renderHome();

    expect(screen.getByRole('link', { name: TRANSPORTS_COPY.title })).toHaveAttribute(
      'href',
      AppPath.Transports,
    );
    await user.click(await screen.findByRole('link', { name: `${AT_RISK} ${AT_RISK_LABEL}` }));

    expect(urlOf(router.state.location)).toBe(
      `${AppPath.Transports}?${toSearchParams(AT_RISK_FILTERS)}`,
    );
  });

  it('keeps its links and says so when the counts fail', async () => {
    server.use(mockHttp.get(TRANSPORTS_URL, () => emptyResponse(HttpStatus.InternalServerError)));
    renderHome();

    expect(await screen.findByRole('alert')).toHaveTextContent(TRANSPORTS_COPY.countsError);
    expect(screen.getByRole('link', { name: TRANSPORTS_COPY.title })).toBeVisible();
    expect(screen.getByRole('link', { name: AT_RISK_LABEL })).toBeVisible();
  });
});
