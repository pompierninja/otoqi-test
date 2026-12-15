import { expect, test, type Page } from '@playwright/test';
import { LOGIN_COPY } from '../src/features/auth/auth.copy';
import type { Credentials } from '../src/features/auth/types/credentials';
import { countryName } from '../src/features/transports/helpers/countryName';
import { STATUS_LABEL, TRANSPORTS_COPY } from '../src/features/transports/transports.copy';
import { Country } from '../src/features/transports/types/country';

// The brief's accounts, seeded by the stack's release job.
const ADMIN: Credentials = { email: 'admin@otoqi.com', password: 'Admin2024!' };
const VIEWER: Credentials = { email: 'viewer@otoqi.com', password: 'Viewer2024!' };
const COUNTRY = countryName(Country.FR);
// A badge's cell reads one status, nothing else.
const STATUS_BADGE = new RegExp(`^(${Object.values(STATUS_LABEL).join('|')})$`);

async function signIn(page: Page, { email, password }: Credentials): Promise<void> {
  await page.goto('/');
  await page.getByLabel(LOGIN_COPY.email).fill(email);
  await page.getByLabel(LOGIN_COPY.password).fill(password);
  await page.getByRole('button', { name: LOGIN_COPY.submit }).click();
}

async function filterByCountry(page: Page): Promise<void> {
  await page.getByRole('combobox', { name: TRANSPORTS_COPY.countryFilter }).fill(COUNTRY);
  await page.getByRole('option', { name: COUNTRY }).click();
}

test('lets an admin filter, change a status and keep it across a reload', async ({ page }) => {
  await signIn(page, ADMIN);
  await filterByCountry(page);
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
  await expect(page.getByRole('heading', { name: TRANSPORTS_COPY.title })).toBeVisible();
  await filterByCountry(page);
  await expect(status.getByRole('option', { selected: true })).toHaveText(changed);

  // Back to the status it had, so the next run starts from the same data.
  await status.selectOption({ label: original });
  await expect(row.getByRole('status')).toHaveText(TRANSPORTS_COPY.statusSaved(id, original));
});

test('shows a viewer badges and no status control', async ({ page }) => {
  await signIn(page, VIEWER);
  const rows = page.getByRole('row');

  await expect(rows.getByRole('cell', { name: STATUS_BADGE }).first()).toBeVisible();
  await expect(rows.getByRole('combobox')).toHaveCount(0);
});
