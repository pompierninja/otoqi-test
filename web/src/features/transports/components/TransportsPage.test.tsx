import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { HttpResponse, http as mockHttp } from 'msw';
import type { Location } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppPath } from '../../../app/app.constants';
import { API_BASE, HttpStatus } from '../../../shared/api/api.constants';
import {
  CURSOR_PARAM,
  LINK_HEADER,
  PAGE_SIZE,
  TOTAL_COUNT_HEADER,
} from '../../../shared/pagination/pagination.constants';
import { PAGINATION_COPY } from '../../../shared/pagination/pagination.copy';
import { SEARCH_DEBOUNCE_MS } from '../../../shared/ui/ui.constants';
import { UI_COPY } from '../../../shared/ui/ui.copy';
import { emptyResponse } from '../../../test/emptyResponse';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { server } from '../../../test/server';
import { ADMIN_SESSION, VIEWER_SESSION } from '../../../test/sessions';
import { countryName } from '../helpers/countryName';
import { formatScheduledAt } from '../helpers/formatScheduledAt';
import { toSearchParams } from '../helpers/toSearchParams';
import { ARIA_SORT, DEFAULT_SORT, TRANSPORTS_PATH } from '../transports.constants';
import {
  COLUMN_LABEL,
  STATUS_LABEL,
  STATUS_UPDATE_ERRORS,
  TRANSPORTS_COPY,
} from '../transports.copy';
import { Country } from '../types/country';
import { SortOrder } from '../types/sortOrder';
import type { Transport } from '../types/transport';
import type { TransportQuery } from '../types/transportQuery';
import { TransportStatus } from '../types/transportStatus';
import { TransportsPage } from './TransportsPage';

const TRANSPORTS_URL = `${API_BASE}${TRANSPORTS_PATH}`;
const TRANSPORT_URL = `${TRANSPORTS_URL}/:id`;
const NOT_FOUND_MESSAGE = 'Transport not found';
const FIRST_PAGE_QUERY = {
  sort: DEFAULT_SORT.key,
  order: DEFAULT_SORT.order,
  limit: String(PAGE_SIZE),
};
const SHARED_QUERY = {
  status: TransportStatus.AtRisk,
  country: Country.ES,
  sort: 'driver_name',
  order: SortOrder.Descending,
} satisfies Partial<TransportQuery>;
const SHARED_URL = `${AppPath.Transports}?${toSearchParams(SHARED_QUERY)}`;
const INVALID_URL = `${AppPath.Transports}?status=atrisk&sort=password`;
// Carlos García's transport, found by his name typed without its accent.
const SEARCH = 'garcia';
const FIRST_NAME = 'carlos';
const FULL_NAME = `${FIRST_NAME} ${SEARCH}`;
const SEARCH_URL = `${AppPath.Transports}?${toSearchParams({ q: SEARCH })}`;

const TRANSPORTS: Transport[] = [
  {
    id: 'TRP-004',
    vehicle_plate: 'LT-370-ZB',
    from_location: 'Lyon Part-Dieu',
    to_location: 'Villeurbanne',
    driver_name: 'Emma Durand',
    status: TransportStatus.Start,
    scheduled_at: '2025-05-13T13:00:00.000Z',
    country: Country.FR,
  },
  {
    id: 'TRP-001',
    vehicle_plate: 'VX-658-CS',
    from_location: 'Bilbao Casco Viejo',
    to_location: 'Getxo',
    driver_name: 'Carlos García',
    status: TransportStatus.Start,
    scheduled_at: '2025-05-18T08:00:00.000Z',
    country: Country.ES,
  },
  {
    id: 'TRP-005',
    vehicle_plate: 'RJ-949-UT',
    from_location: 'Barcelona Eixample',
    to_location: 'Hospitalet',
    driver_name: 'Javier Torres',
    status: TransportStatus.AtRisk,
    scheduled_at: '2025-06-18T08:00:00.000Z',
    country: Country.ES,
  },
];
const [FIRST] = TRANSPORTS;
const COUNTRIES = Object.values(Country);
// Typed into the country filter: part of one name, in another case.
const COUNTRY_SEARCH = 'SPA';
// Two full pages and a short third one.
const LAST_PAGE_ROWS = 20;
const MANY_TRANSPORTS = Array.from({ length: 2 * PAGE_SIZE + LAST_PAGE_ROWS }, (_, index) => ({
  ...FIRST,
  id: `TRP-${index}`,
}));

// Answers as the API does: the search and the filters narrow the list, a page holds `limit` rows
// after its cursor (an offset here, opaque to the app), and a Link header leads to the next page. It
// reads the rows at each request, so a test can change them; it ignores the sort, which the app must
// not redo.
function serveTransports(transports: readonly Transport[]): Record<string, string>[] {
  const sentQueries: Record<string, string>[] = [];
  server.use(
    mockHttp.get(TRANSPORTS_URL, ({ request }) => {
      const url = new URL(request.url);
      const params = Object.fromEntries(url.searchParams);
      sentQueries.push(params);
      const query: Partial<Record<keyof TransportQuery, string>> = params;
      const matching = transports.filter(
        (transport) =>
          found(query.q, transport) &&
          matches(query.status, transport.status) &&
          matches(query.country, transport.country),
      );
      const start = Number(query.cursor ?? 0);
      const end = start + Number(query.limit);
      const headers = new Headers({ [TOTAL_COUNT_HEADER]: String(matching.length) });
      if (end < matching.length) {
        url.searchParams.set(CURSOR_PARAM, String(end));
        headers.set(LINK_HEADER, `<${url.pathname}${url.search}>; rel="next"`);
      }
      return HttpResponse.json(matching.slice(start, end), { headers });
    }),
  );
  return sentQueries;
}

// A filter left out matches every row.
function matches(filter: string | undefined, value: string): boolean {
  return filter === undefined || filter === value;
}

// Each word in one text field, accents, case and separators aside, as the API reads a search.
function found(q: string | undefined, transport: Transport): boolean {
  const fields = [
    transport.id,
    transport.vehicle_plate,
    transport.from_location,
    transport.to_location,
    transport.driver_name,
  ].map(searchKey);
  return (
    q === undefined ||
    q.split(' ').every((word) => fields.some((field) => field.includes(searchKey(word))))
  );
}

function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();
}

function rowOf(id: string): HTMLElement {
  return screen.getByRole('row', { name: (name) => name.startsWith(`${id} `) });
}

function rowIds(): (string | null)[] {
  return screen.getAllByRole('rowheader').map((cell) => cell.textContent);
}

// The date, then the time and zone, as the cell reads them.
function scheduledText(iso: string): string {
  const { date, time } = formatScheduledAt(iso);
  return `${date} ${time}`;
}

function titleWithTotal(total: number): string {
  return `${TRANSPORTS_COPY.title} ${total}`;
}

function range(first: number, last: number): string {
  return PAGINATION_COPY.range(first, last, MANY_TRANSPORTS.length);
}

function paramsOf({ search }: Location): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(search));
}

function filterNamed(name: string): HTMLElement {
  return screen.getByRole('combobox', { name });
}

// As a user does: open the filter, then pick the option.
async function chooseFilter(user: UserEvent, filter: string, option: string): Promise<void> {
  await user.click(filterNamed(filter));
  await user.click(await screen.findByRole('option', { name: option }));
}

function searchField(): HTMLElement {
  return screen.getByRole('searchbox', { name: TRANSPORTS_COPY.search });
}

// Runs the timers due within `ms`, then lets what they started settle: a request, its answer, a render.
async function wait(ms: number): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(ms));
}

function listedOptions(): (string | null)[] {
  return within(screen.getByRole('listbox'))
    .getAllByRole('option')
    .map((option) => option.textContent);
}

describe('TransportsPage', () => {
  it("shows the brief's columns", async () => {
    serveTransports(TRANSPORTS);
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });

    await screen.findByRole('rowheader', { name: FIRST.id });

    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      COLUMN_LABEL.id,
      COLUMN_LABEL.vehicle_plate,
      COLUMN_LABEL.from_location,
      COLUMN_LABEL.to_location,
      COLUMN_LABEL.driver_name,
      COLUMN_LABEL.status,
      COLUMN_LABEL.scheduled_at,
      COLUMN_LABEL.country,
    ]);
    // As a screen reader reads each cell: a drawn mark, the driver's avatar or the flag, says nothing.
    const cells = within(rowOf(FIRST.id)).getAllByRole('cell');
    const cellNames = [
      FIRST.vehicle_plate,
      FIRST.from_location,
      FIRST.to_location,
      FIRST.driver_name,
      STATUS_LABEL[FIRST.status],
      scheduledText(FIRST.scheduled_at),
      countryName(FIRST.country),
    ];
    expect(cells).toHaveLength(cellNames.length);
    cells.forEach((cell, column) => expect(cell).toHaveAccessibleName(cellNames[column]));
    expect(rowIds()).toEqual(TRANSPORTS.map(({ id }) => id));
  });

  it('sends the chosen filters and leaves "All" out', async () => {
    const sentQueries = serveTransports(TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    const { statusFilter, countryFilter, all } = TRANSPORTS_COPY;
    const reset = screen.getByRole('button', { name: TRANSPORTS_COPY.reset });

    expect(await screen.findByRole('heading', { name: titleWithTotal(3) })).toBeVisible();
    expect(filterNamed(statusFilter)).toHaveValue(all);
    expect(reset).toHaveAttribute('aria-disabled', 'true');

    await chooseFilter(user, statusFilter, STATUS_LABEL[TransportStatus.AtRisk]);
    expect(await screen.findByRole('heading', { name: titleWithTotal(1) })).toBeVisible();
    expect(filterNamed(statusFilter)).toHaveValue(STATUS_LABEL[TransportStatus.AtRisk]);

    await chooseFilter(user, countryFilter, countryName(Country.ES));
    await chooseFilter(user, statusFilter, all);
    expect(await screen.findByRole('heading', { name: titleWithTotal(2) })).toBeVisible();

    await user.click(reset);
    expect(await screen.findByRole('heading', { name: titleWithTotal(3) })).toBeVisible();
    expect(filterNamed(countryFilter)).toHaveValue(all);
    expect(reset).toHaveAttribute('aria-disabled', 'true');
    await waitFor(() =>
      expect(sentQueries).toEqual([
        FIRST_PAGE_QUERY,
        { ...FIRST_PAGE_QUERY, status: TransportStatus.AtRisk },
        { ...FIRST_PAGE_QUERY, status: TransportStatus.AtRisk, country: Country.ES },
        { ...FIRST_PAGE_QUERY, country: Country.ES },
        FIRST_PAGE_QUERY,
      ]),
    );
  });

  it('reads its filters and sort from the URL and sends them to the API', async () => {
    const sentQueries = serveTransports(TRANSPORTS);
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION, url: SHARED_URL });

    expect(await screen.findByRole('heading', { name: titleWithTotal(1) })).toBeVisible();
    expect(filterNamed(TRANSPORTS_COPY.statusFilter)).toHaveValue(
      STATUS_LABEL[TransportStatus.AtRisk],
    );
    expect(filterNamed(TRANSPORTS_COPY.countryFilter)).toHaveValue(countryName(Country.ES));
    expect(screen.getByRole('columnheader', { name: COLUMN_LABEL.driver_name })).toHaveAttribute(
      'aria-sort',
      ARIA_SORT[SortOrder.Descending],
    );
    expect(sentQueries).toEqual([{ ...FIRST_PAGE_QUERY, ...SHARED_QUERY }]);
  });

  it('writes each filter and sort in the URL, and leaves the defaults out', async () => {
    serveTransports(TRANSPORTS);
    const user = userEvent.setup();
    const { router } = renderWithProviders(<TransportsPage />, {
      session: VIEWER_SESSION,
      url: AppPath.Transports,
    });
    await screen.findByRole('rowheader', { name: FIRST.id });

    await chooseFilter(user, TRANSPORTS_COPY.statusFilter, STATUS_LABEL[TransportStatus.AtRisk]);
    expect(paramsOf(router.state.location)).toEqual({ status: TransportStatus.AtRisk });

    await user.click(screen.getByRole('button', { name: COLUMN_LABEL.driver_name }));
    expect(paramsOf(router.state.location)).toEqual({
      status: TransportStatus.AtRisk,
      sort: 'driver_name',
    });

    await user.click(screen.getByRole('button', { name: TRANSPORTS_COPY.reset }));
    expect(paramsOf(router.state.location)).toEqual({ sort: 'driver_name' });

    await user.click(screen.getByRole('button', { name: COLUMN_LABEL.scheduled_at }));
    expect(router.state.location.search).toBe('');
  });

  it('goes back to the view before, at its first page', async () => {
    const sentQueries = serveTransports(MANY_TRANSPORTS);
    const user = userEvent.setup();
    const { router } = renderWithProviders(<TransportsPage />, {
      session: VIEWER_SESSION,
      url: AppPath.Transports,
    });
    const next = await screen.findByRole('button', { name: PAGINATION_COPY.next });
    await user.click(screen.getByRole('button', { name: COLUMN_LABEL.driver_name }));
    await waitFor(() => expect(next).toHaveAttribute('aria-disabled', 'false'));
    await user.click(next);
    await screen.findByText(range(PAGE_SIZE + 1, 2 * PAGE_SIZE));

    await act(() => router.navigate(-1));

    expect(await screen.findByText(range(1, PAGE_SIZE))).toBeVisible();
    expect(screen.getByRole('columnheader', { name: COLUMN_LABEL.scheduled_at })).toHaveAttribute(
      'aria-sort',
      ARIA_SORT[DEFAULT_SORT.order],
    );
    expect(sentQueries).not.toContainEqual({
      ...FIRST_PAGE_QUERY,
      [CURSOR_PARAM]: String(PAGE_SIZE),
    });
  });

  it('reads a value the API would refuse as its default, never as an error', async () => {
    const sentQueries = serveTransports(TRANSPORTS);
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION, url: INVALID_URL });

    expect(await screen.findByRole('rowheader', { name: FIRST.id })).toBeVisible();
    expect(sentQueries).toEqual([FIRST_PAGE_QUERY]);
  });

  it('lists every country with "All" first, and narrows the list as the user types', async () => {
    serveTransports(TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });

    await user.click(filterNamed(TRANSPORTS_COPY.countryFilter));
    expect(listedOptions()).toEqual([TRANSPORTS_COPY.all, ...COUNTRIES.map(countryName)]);

    await user.keyboard(COUNTRY_SEARCH);
    expect(listedOptions()).toEqual([countryName(Country.ES)]);
  });

  it('chooses the highlighted country with the keyboard', async () => {
    const sentQueries = serveTransports(TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    await screen.findByRole('rowheader', { name: FIRST.id });

    await user.click(filterNamed(TRANSPORTS_COPY.countryFilter));
    await user.keyboard(`${COUNTRY_SEARCH}{ArrowDown}{Enter}`);

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(filterNamed(TRANSPORTS_COPY.countryFilter)).toHaveValue(countryName(Country.ES));
    await waitFor(() =>
      expect(sentQueries.at(-1)).toEqual({ ...FIRST_PAGE_QUERY, country: Country.ES }),
    );
  });

  it('closes the options on Escape and keeps the filter as it was', async () => {
    const sentQueries = serveTransports(TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    await screen.findByRole('rowheader', { name: FIRST.id });
    const countryFilter = filterNamed(TRANSPORTS_COPY.countryFilter);

    await user.click(countryFilter);
    await user.keyboard(COUNTRY_SEARCH);
    expect(screen.getByRole('listbox')).toBeVisible();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(countryFilter).toHaveValue(TRANSPORTS_COPY.all);
    expect(sentQueries).toEqual([FIRST_PAGE_QUERY]);
  });

  it('lists the statuses under their own names', async () => {
    serveTransports(TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });

    await user.click(filterNamed(TRANSPORTS_COPY.statusFilter));

    expect(listedOptions()).toEqual([
      TRANSPORTS_COPY.all,
      ...Object.values(TransportStatus).map((status) => STATUS_LABEL[status]),
    ]);
  });

  it("sends the clicked column's sort and order, and marks it with aria-sort", async () => {
    const sentQueries = serveTransports(TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    await screen.findByRole('rowheader', { name: FIRST.id });
    const scheduled = screen.getByRole('columnheader', { name: COLUMN_LABEL.scheduled_at });
    const driver = screen.getByRole('columnheader', { name: COLUMN_LABEL.driver_name });

    expect(scheduled).toHaveAttribute('aria-sort', ARIA_SORT[SortOrder.Ascending]);
    expect(driver).not.toHaveAttribute('aria-sort');

    await user.click(within(driver).getByRole('button'));
    expect(driver).toHaveAttribute('aria-sort', ARIA_SORT[SortOrder.Ascending]);
    expect(scheduled).not.toHaveAttribute('aria-sort');

    await user.click(within(driver).getByRole('button'));
    expect(driver).toHaveAttribute('aria-sort', ARIA_SORT[SortOrder.Descending]);
    await waitFor(() =>
      expect(sentQueries).toEqual([
        FIRST_PAGE_QUERY,
        { ...FIRST_PAGE_QUERY, sort: 'driver_name', order: SortOrder.Ascending },
        { ...FIRST_PAGE_QUERY, sort: 'driver_name', order: SortOrder.Descending },
      ]),
    );
    expect(rowIds()).toEqual(TRANSPORTS.map(({ id }) => id));
  });

  it("pages forward with the Link's cursor and back to the page before", async () => {
    const sentQueries = serveTransports(MANY_TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    const next = await screen.findByRole('button', { name: PAGINATION_COPY.next });
    const previous = screen.getByRole('button', { name: PAGINATION_COPY.previous });

    expect(screen.getByText(range(1, PAGE_SIZE))).toBeVisible();
    expect(previous).toHaveAttribute('aria-disabled', 'true');

    await user.click(next);
    expect(await screen.findByText(range(PAGE_SIZE + 1, 2 * PAGE_SIZE))).toBeVisible();
    await waitFor(() => expect(next).toHaveAttribute('aria-disabled', 'false'));
    await user.click(next);
    expect(await screen.findByText(range(2 * PAGE_SIZE + 1, MANY_TRANSPORTS.length))).toBeVisible();
    await waitFor(() => expect(screen.getAllByRole('rowheader')).toHaveLength(LAST_PAGE_ROWS));
    expect(next).toHaveAttribute('aria-disabled', 'true');

    await user.click(previous);
    expect(await screen.findByText(range(PAGE_SIZE + 1, 2 * PAGE_SIZE))).toBeVisible();
    await user.click(previous);
    expect(await screen.findByText(range(1, PAGE_SIZE))).toBeVisible();
    expect(previous).toHaveAttribute('aria-disabled', 'true');
    expect(previous).toHaveFocus();
    expect(sentQueries.slice(0, 3).map((query) => query[CURSOR_PARAM])).toEqual([
      undefined,
      String(PAGE_SIZE),
      String(2 * PAGE_SIZE),
    ]);
  });

  it('holds Next, and the focus on it, until the next page arrives', async () => {
    let lists = 0;
    // The second page waits for the test's go, so the first one still shows meanwhile.
    let answerNextPage = (): void => undefined;
    const nextPageAnswered = new Promise<void>((resolve) => {
      answerNextPage = resolve;
    });
    serveTransports(MANY_TRANSPORTS);
    server.use(
      // Answers nothing, so the request goes on to the list above once let through.
      mockHttp.get(TRANSPORTS_URL, async () => {
        lists += 1;
        if (lists > 1) {
          await nextPageAnswered;
        }
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    const next = await screen.findByRole('button', { name: PAGINATION_COPY.next });

    await user.click(next);

    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(next).toHaveFocus();
    // Pressed again while it waits, it asks for nothing more.
    await user.keyboard('{Enter}');
    answerNextPage();
    await waitFor(() => expect(next).toHaveAttribute('aria-disabled', 'false'));
    expect(next).toHaveFocus();
    expect(screen.getByText(range(PAGE_SIZE + 1, 2 * PAGE_SIZE))).toBeVisible();
    expect(lists).toBe(2);
  });

  it('starts again from the first page when a filter or the sort changes', async () => {
    const sentQueries = serveTransports(MANY_TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    const next = await screen.findByRole('button', { name: PAGINATION_COPY.next });

    await user.click(next);
    await screen.findByText(range(PAGE_SIZE + 1, 2 * PAGE_SIZE));
    await chooseFilter(user, TRANSPORTS_COPY.countryFilter, countryName(FIRST.country));
    expect(await screen.findByText(range(1, PAGE_SIZE))).toBeVisible();

    await waitFor(() => expect(next).toHaveAttribute('aria-disabled', 'false'));
    await user.click(next);
    await screen.findByText(range(PAGE_SIZE + 1, 2 * PAGE_SIZE));
    await user.click(screen.getByRole('button', { name: COLUMN_LABEL.driver_name }));
    expect(await screen.findByText(range(1, PAGE_SIZE))).toBeVisible();

    await waitFor(() =>
      expect(sentQueries.map((query) => query[CURSOR_PARAM])).toEqual([
        undefined,
        String(PAGE_SIZE),
        undefined,
        String(PAGE_SIZE),
        undefined,
      ]),
    );
  });

  it('shows the total from X-Total-Count', async () => {
    const total = 230;
    server.use(
      mockHttp.get(TRANSPORTS_URL, () =>
        HttpResponse.json(TRANSPORTS, { headers: { [TOTAL_COUNT_HEADER]: String(total) } }),
      ),
    );
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });

    expect(await screen.findByRole('heading', { name: titleWithTotal(total) })).toBeVisible();
    expect(screen.getAllByRole('rowheader')).toHaveLength(TRANSPORTS.length);
  });

  it('shows badges and no select to a viewer', async () => {
    serveTransports(TRANSPORTS);
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    await screen.findByRole('rowheader', { name: FIRST.id });

    const row = within(rowOf(FIRST.id));

    expect(row.getByText(STATUS_LABEL[FIRST.status])).toBeVisible();
    expect(row.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('lets an admin change a status and shows it after the refetch', async () => {
    const newStatus = TransportStatus.AtRisk;
    const transports = [...TRANSPORTS];
    let lists = 0;
    const sentUpdates: unknown[] = [];
    // The refetch waits for the test's go, so the row can be seen while it is still pending.
    let answerRefetch = (): void => undefined;
    const refetchAnswered = new Promise<void>((resolve) => {
      answerRefetch = resolve;
    });
    serveTransports(transports);
    server.use(
      // Answers nothing, so the request goes on to the list above once let through.
      mockHttp.get(TRANSPORTS_URL, async () => {
        lists += 1;
        if (lists > 1) {
          await refetchAnswered;
        }
      }),
      mockHttp.patch(TRANSPORT_URL, async ({ request, params }) => {
        sentUpdates.push({ id: params.id, body: await request.json() });
        transports[0] = { ...FIRST, status: newStatus };
        return HttpResponse.json(transports[0]);
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: ADMIN_SESSION });
    const select = await screen.findByRole('combobox', {
      name: TRANSPORTS_COPY.statusOf(FIRST.id),
    });

    await user.selectOptions(select, STATUS_LABEL[newStatus]);

    await waitFor(() => expect(lists).toBe(2));
    expect(select).toHaveAttribute('aria-disabled', 'true');
    expect(select).toHaveFocus();
    expect(select).toHaveValue(newStatus);
    // Changed again while it saves, it sends nothing and keeps the status asked for.
    await user.selectOptions(select, STATUS_LABEL[TransportStatus.Finish]);
    expect(select).toHaveValue(newStatus);
    answerRefetch();
    await waitFor(() => expect(select).toHaveAttribute('aria-disabled', 'false'));
    expect(select).toHaveFocus();
    expect(select).toHaveValue(newStatus);
    expect(sentUpdates).toEqual([{ id: FIRST.id, body: { status: newStatus } }]);
  });

  it('says why on the row when the update fails', async () => {
    serveTransports(TRANSPORTS);
    server.use(
      mockHttp.patch(TRANSPORT_URL, () =>
        HttpResponse.json({ error: NOT_FOUND_MESSAGE }, { status: HttpStatus.NotFound }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: ADMIN_SESSION });
    const select = await screen.findByRole('combobox', {
      name: TRANSPORTS_COPY.statusOf(FIRST.id),
    });

    await user.selectOptions(select, STATUS_LABEL[TransportStatus.AtRisk]);

    expect(await within(rowOf(FIRST.id)).findByRole('alert')).toHaveTextContent(
      STATUS_UPDATE_ERRORS.notFound,
    );
    expect(select).toHaveAttribute('aria-disabled', 'false');
    expect(select).toHaveValue(FIRST.status);
  });

  it('confirms a status change on its row', async () => {
    const newStatus = TransportStatus.Finish;
    const transports = [...TRANSPORTS];
    serveTransports(transports);
    server.use(
      mockHttp.patch(TRANSPORT_URL, () => {
        transports[0] = { ...FIRST, status: newStatus };
        return HttpResponse.json(transports[0]);
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: ADMIN_SESSION });
    const select = await screen.findByRole('combobox', {
      name: TRANSPORTS_COPY.statusOf(FIRST.id),
    });
    // A live region is announced when its content changes, so it is there, empty, beforehand.
    const confirmation = within(rowOf(FIRST.id)).getByRole('status');

    expect(confirmation).toBeEmptyDOMElement();

    await user.selectOptions(select, STATUS_LABEL[newStatus]);

    await waitFor(() =>
      expect(confirmation).toHaveTextContent(
        TRANSPORTS_COPY.statusSaved(FIRST.id, STATUS_LABEL[newStatus]),
      ),
    );
    expect(select).toHaveValue(newStatus);
  });

  it('shows skeleton rows while the list first loads', async () => {
    // The list waits for the test's go, so its first load can be seen.
    let answerList = (): void => undefined;
    const listAnswered = new Promise<void>((resolve) => {
      answerList = resolve;
    });
    serveTransports(TRANSPORTS);
    server.use(
      // Answers nothing, so the request goes on to the list above once let through.
      mockHttp.get(TRANSPORTS_URL, async () => {
        await listAnswered;
      }),
    );
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });

    expect(screen.getByRole('table', { busy: true })).toBeVisible();
    expect(screen.getByText(TRANSPORTS_COPY.loading)).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('rowheader')).not.toBeInTheDocument();

    answerList();

    expect(await screen.findByRole('rowheader', { name: FIRST.id })).toBeVisible();
    expect(screen.getByRole('table', { busy: false })).toBeVisible();
  });

  it('offers to reset the filters when nothing matches', async () => {
    const sentQueries = serveTransports(TRANSPORTS);
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
    await screen.findByRole('rowheader', { name: FIRST.id });

    await chooseFilter(user, TRANSPORTS_COPY.statusFilter, STATUS_LABEL[TransportStatus.Finish]);
    expect(await screen.findByText(TRANSPORTS_COPY.noMatch)).toBeVisible();

    await user.click(screen.getByRole('button', { name: TRANSPORTS_COPY.resetFilters }));

    expect(await screen.findByRole('rowheader', { name: FIRST.id })).toBeVisible();
    expect(sentQueries.at(-1)).toEqual(FIRST_PAGE_QUERY);
  });

  it('shows the empty state', async () => {
    serveTransports([]);
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });

    expect(await screen.findByText(TRANSPORTS_COPY.empty)).toBeVisible();
    expect(screen.getByRole('heading', { name: titleWithTotal(0) })).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: TRANSPORTS_COPY.resetFilters }),
    ).not.toBeInTheDocument();
  });

  it('shows a page its rows have left as empty, with the way back', async () => {
    // A full page of Start, then one more: the one row of the second page.
    const transports = Array.from({ length: PAGE_SIZE + 1 }, (_, index) => ({
      ...FIRST,
      id: `TRP-${index}`,
    }));
    const lastRow = transports.length - 1;
    serveTransports(transports);
    server.use(
      mockHttp.patch(TRANSPORT_URL, async ({ request }) => {
        const { status } = (await request.json()) as Pick<Transport, 'status'>;
        transports[lastRow] = { ...transports[lastRow], status };
        return HttpResponse.json(transports[lastRow]);
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: ADMIN_SESSION });
    await chooseFilter(user, TRANSPORTS_COPY.statusFilter, STATUS_LABEL[FIRST.status]);
    await user.click(await screen.findByRole('button', { name: PAGINATION_COPY.next }));
    const lastPage = PAGE_SIZE + 1;
    expect(
      await screen.findByText(PAGINATION_COPY.range(lastPage, lastPage, lastPage)),
    ).toBeVisible();

    // Its one row leaves the filter: the page refetches to no row, and the total to the first page.
    await user.selectOptions(
      screen.getByRole('combobox', { name: TRANSPORTS_COPY.statusOf(transports[lastRow].id) }),
      STATUS_LABEL[TransportStatus.Finish],
    );

    expect(await screen.findByText(TRANSPORTS_COPY.emptiedPage)).toBeVisible();
    expect(screen.getByRole('heading', { name: titleWithTotal(PAGE_SIZE) })).toBeVisible();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(
      screen.queryByText(PAGINATION_COPY.range(lastPage, PAGE_SIZE, PAGE_SIZE)),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: PAGINATION_COPY.previous }));

    expect(await screen.findByText(PAGINATION_COPY.range(1, PAGE_SIZE, PAGE_SIZE))).toBeVisible();
  });

  it('shows the error state when the total is missing', async () => {
    server.use(mockHttp.get(TRANSPORTS_URL, () => HttpResponse.json(TRANSPORTS)));
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });

    expect(await screen.findByRole('alert')).toHaveTextContent(TRANSPORTS_COPY.loadError);
    expect(screen.getByRole('button', { name: TRANSPORTS_COPY.retry })).toHaveAttribute(
      'aria-disabled',
      'false',
    );
    expect(screen.queryByText(TRANSPORTS_COPY.empty)).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the error state with a retry', async () => {
    serveTransports(TRANSPORTS);
    // A handler added later answers first: the first request fails, the retry is served.
    server.use(
      mockHttp.get(TRANSPORTS_URL, () => emptyResponse(HttpStatus.InternalServerError), {
        once: true,
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });

    expect(await screen.findByRole('alert')).toHaveTextContent(TRANSPORTS_COPY.loadError);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: TRANSPORTS_COPY.retry }));

    expect(await screen.findByRole('rowheader', { name: FIRST.id })).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  describe('search', () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      // Testing Library lets React settle on a timer it advances under Jest's fake timers only.
      vi.stubGlobal('jest', { advanceTimersByTime: vi.advanceTimersByTime });
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    });

    function setUpUser(delay = 0): UserEvent {
      return userEvent.setup({ advanceTimers: vi.advanceTimersByTime, delay });
    }

    it('searches once the typing pauses', async () => {
      const sentQueries = serveTransports(TRANSPORTS);
      const user = setUpUser();
      const { router } = renderWithProviders(<TransportsPage />, {
        session: VIEWER_SESSION,
        url: AppPath.Transports,
      });
      await wait(0);

      await user.type(searchField(), SEARCH);
      await wait(SEARCH_DEBOUNCE_MS - 1);
      expect(sentQueries).toEqual([FIRST_PAGE_QUERY]);
      expect(router.state.location.search).toBe('');

      await wait(1);
      expect(sentQueries).toEqual([FIRST_PAGE_QUERY, { ...FIRST_PAGE_QUERY, q: SEARCH }]);
      expect(paramsOf(router.state.location)).toEqual({ q: SEARCH });
      await waitFor(() => expect(rowIds()).toEqual([TRANSPORTS[1].id]));
    });

    it('asks once for a word typed in one go', async () => {
      const sentQueries = serveTransports(TRANSPORTS);
      // Every key comes before the pause would end: one word, one request.
      const user = setUpUser(SEARCH_DEBOUNCE_MS / 2);
      renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
      await wait(0);

      await user.type(searchField(), SEARCH);
      await wait(SEARCH_DEBOUNCE_MS);

      expect(sentQueries).toEqual([FIRST_PAGE_QUERY, { ...FIRST_PAGE_QUERY, q: SEARCH }]);
    });

    it('searches at once on Enter', async () => {
      const sentQueries = serveTransports(TRANSPORTS);
      const user = setUpUser();
      const { router } = renderWithProviders(<TransportsPage />, {
        session: VIEWER_SESSION,
        url: AppPath.Transports,
      });
      await wait(0);

      await user.type(searchField(), `${SEARCH}{Enter}`);
      await wait(0);
      expect(paramsOf(router.state.location)).toEqual({ q: SEARCH });
      expect(sentQueries).toEqual([FIRST_PAGE_QUERY, { ...FIRST_PAGE_QUERY, q: SEARCH }]);

      await wait(SEARCH_DEBOUNCE_MS);
      expect(sentQueries).toHaveLength(2);
    });

    it('removes the search with the clear button and with Escape', async () => {
      serveTransports(TRANSPORTS);
      const user = setUpUser();
      const { router } = renderWithProviders(<TransportsPage />, {
        session: VIEWER_SESSION,
        url: SEARCH_URL,
      });
      await wait(0);

      await user.click(screen.getByRole('button', { name: UI_COPY.clearSearch }));
      await wait(0);
      expect(searchField()).toHaveValue('');
      expect(router.state.location.search).toBe('');

      await user.type(searchField(), `${SEARCH}{Enter}`);
      await wait(0);
      expect(paramsOf(router.state.location)).toEqual({ q: SEARCH });

      await user.keyboard('{Escape}');
      await wait(0);
      expect(searchField()).toHaveValue('');
      expect(router.state.location.search).toBe('');
    });

    it('keeps a filter changed while the search waits', async () => {
      const sentQueries = serveTransports(TRANSPORTS);
      const user = setUpUser();
      const { router } = renderWithProviders(<TransportsPage />, {
        session: VIEWER_SESSION,
        url: AppPath.Transports,
      });
      await wait(0);

      await user.type(searchField(), SEARCH);
      await chooseFilter(user, TRANSPORTS_COPY.statusFilter, STATUS_LABEL[TransportStatus.Start]);
      await wait(SEARCH_DEBOUNCE_MS);

      expect(paramsOf(router.state.location)).toEqual({ q: SEARCH, status: TransportStatus.Start });
      expect(filterNamed(TRANSPORTS_COPY.statusFilter)).toHaveValue(
        STATUS_LABEL[TransportStatus.Start],
      );
      expect(sentQueries.at(-1)).toEqual({
        ...FIRST_PAGE_QUERY,
        q: SEARCH,
        status: TransportStatus.Start,
      });
    });

    it('leaves the search in one step with Back, the field following', async () => {
      serveTransports(TRANSPORTS);
      const user = setUpUser();
      const { router } = renderWithProviders(<TransportsPage />, {
        session: VIEWER_SESSION,
        url: AppPath.Transports,
      });
      await wait(0);
      await user.type(searchField(), FIRST_NAME);
      await wait(SEARCH_DEBOUNCE_MS);
      await user.type(searchField(), ` ${SEARCH}`);
      await wait(SEARCH_DEBOUNCE_MS);
      expect(paramsOf(router.state.location)).toEqual({ q: FULL_NAME });

      await act(() => router.navigate(-1));

      expect(router.state.location.search).toBe('');
      expect(searchField()).toHaveValue('');
      expect(searchField()).toHaveFocus();
    });

    it('clears the search with Reset', async () => {
      const sort = 'driver_name';
      serveTransports(TRANSPORTS);
      const user = setUpUser();
      const { router } = renderWithProviders(<TransportsPage />, {
        session: VIEWER_SESSION,
        url: `${AppPath.Transports}?${toSearchParams({ q: SEARCH, status: TransportStatus.Start, sort })}`,
      });
      await wait(0);

      await user.click(screen.getByRole('button', { name: TRANSPORTS_COPY.reset }));
      await wait(0);

      expect(paramsOf(router.state.location)).toEqual({ sort });
      expect(searchField()).toHaveValue('');
    });

    it('reads the search of a shared link', async () => {
      const sentQueries = serveTransports(TRANSPORTS);
      renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION, url: SEARCH_URL });
      await wait(0);

      expect(searchField()).toHaveValue(SEARCH);
      expect(sentQueries).toEqual([{ ...FIRST_PAGE_QUERY, q: SEARCH }]);
      expect(rowIds()).toEqual([TRANSPORTS[1].id]);
    });

    it('keeps a space typed between two words', async () => {
      serveTransports(TRANSPORTS);
      const user = setUpUser();
      const { router } = renderWithProviders(<TransportsPage />, {
        session: VIEWER_SESSION,
        url: AppPath.Transports,
      });
      await wait(0);

      await user.type(searchField(), `${FIRST_NAME} `);
      await wait(SEARCH_DEBOUNCE_MS);
      expect(paramsOf(router.state.location)).toEqual({ q: FIRST_NAME });
      expect(searchField()).toHaveValue(`${FIRST_NAME} `);

      await user.type(searchField(), SEARCH);
      await wait(SEARCH_DEBOUNCE_MS);
      expect(searchField()).toHaveValue(FULL_NAME);
      expect(paramsOf(router.state.location)).toEqual({ q: FULL_NAME });
    });

    it('announces how many transports match', async () => {
      // The search's page waits for the test's go, so the count can be heard only once it is there.
      let answerSearch = (): void => undefined;
      const searchAnswered = new Promise<void>((resolve) => {
        answerSearch = resolve;
      });
      serveTransports(TRANSPORTS);
      server.use(
        // Answers nothing, so the request goes on to the list above once let through.
        mockHttp.get(TRANSPORTS_URL, async ({ request }) => {
          if (new URL(request.url).searchParams.has('q')) {
            await searchAnswered;
          }
        }),
      );
      const user = setUpUser();
      renderWithProviders(<TransportsPage />, { session: VIEWER_SESSION });
      await wait(0);
      // A live region is announced when its content changes, so it is there, empty, beforehand.
      const matchCount = screen.getByRole('status');
      expect(matchCount).toBeEmptyDOMElement();

      await user.type(searchField(), SEARCH);
      await wait(SEARCH_DEBOUNCE_MS);
      expect(matchCount).toBeEmptyDOMElement();

      answerSearch();
      await wait(0);
      expect(matchCount).toHaveTextContent(TRANSPORTS_COPY.matches(1));
    });
  });
});
