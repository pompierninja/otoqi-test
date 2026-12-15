import { expect, test, type Page } from '@playwright/test';
import { AppPath } from '../src/app/app.constants';
import { LOGIN_COPY } from '../src/features/auth/auth.copy';
import type { Credentials } from '../src/features/auth/types/credentials';
import { countryName } from '../src/features/transports/helpers/countryName';
import { toSearchParams } from '../src/features/transports/helpers/toSearchParams';
import { STATUS_LABEL, TRANSPORTS_COPY } from '../src/features/transports/transports.copy';
import { Country } from '../src/features/transports/types/country';

// The brief's accounts, seeded by the stack's release job.
const ADMIN: Credentials = { email: 'admin@otoqi.com', password: 'Admin2024!' };
const VIEWER: Credentials = { email: 'viewer@otoqi.com', password: 'Viewer2024!' };
const COUNTRY = countryName(Country.FR);
const COUNTRY_LIST = `${AppPath.Transports}?${String(toSearchParams({ country: Country.FR }))}`;
// A badge's cell reads one status, nothing else.
const STATUS_BADGE = new RegExp(`^(${Object.values(STATUS_LABEL).join('|')})$`);

async function signIn(page: Page, { email, password }: Credentials): Promise<void> {
  await page.goto('/');
  await page.getByLabel(LOGIN_COPY.email).fill(email);
  await page.getByLabel(LOGIN_COPY.password).fill(password);
  await page.getByRole('button', { name: LOGIN_COPY.submit }).click();
  await expect(page).toHaveURL(AppPath.Home);
}

test('lets an admin open a shared list, change a status and keep both across a reload', async ({
  page,
}) => {
  await signIn(page, ADMIN);
  await page.goto(COUNTRY_LIST);
  const rows = page.getByRole('row');
  const countryCell = page.getByRole('cell', { name: COUNTRY, exact: true });
  // Only the header row is left without the country once the filtered page is in.
  await expect(rows.filter({ hasNot: countryCell })).toHaveCount(1);

  // Filtered by country alone, the row stays in view whatever its status.
  const row = rows.filter({ has: countryCell }).first();
  const id = await row.getByRole('rowheader').innerText();
  const status = page.getByRole('combobox', { name: TRANSPORTS_COPY.statusOf(id) });
  const original = await status.getByRole('option', { selected: true }).innerText();
  const changed = await status.getByRole('option', { selected: false }).first().innerText();

  await status.selectOption({ label: changed });
  await expect(row.getByRole('status')).toHaveText(TRANSPORTS_COPY.statusSaved(id, changed));

  await page.reload();
  await expect(page).toHaveURL(COUNTRY_LIST);
  await expect(page.getByRole('combobox', { name: TRANSPORTS_COPY.countryFilter })).toHaveValue(
    COUNTRY,
  );
  await expect(status.getByRole('option', { selected: true })).toHaveText(changed);

  // Back to the status it had, so the next run starts from the same data.
  await status.selectOption({ label: original });
  await expect(row.getByRole('status')).toHaveText(TRANSPORTS_COPY.statusSaved(id, original));
});

test('shows a viewer, from the home page, badges and no status control', async ({ page }) => {
  await signIn(page, VIEWER);
  await page.getByRole('main').getByRole('link', { name: TRANSPORTS_COPY.title }).click();
  const rows = page.getByRole('row');

  await expect(page).toHaveURL(AppPath.Transports);
  await expect(rows.getByRole('cell', { name: STATUS_BADGE }).first()).toBeVisible();
  await expect(rows.getByRole('combobox')).toHaveCount(0);
});
