import { test, expect } from '@playwright/test';
const site = 'http://127.0.0.1:4311';
test('local workspace rejects missing credentials and cross-origin requests', async ({
  request,
}) => {
  for (const Origin of [site, 'https://example.invalid'])
    expect(
      (
        await request.post(site + '/api', { headers: { Origin }, data: { action: 'list' } })
      ).status(),
    ).toBe(403);
});
test('write and recover a private lab using Studio', async ({ page }) => {
  await page.goto(site);
  await expect(page.locator('#rows')).toBeVisible();
  await page.locator('#create').click();
  await page.locator('#template').selectOption('lab');
  await page.locator('#title').fill('Temporary topology');
  await page.locator('#start').click();
  await page.locator('.cm-content').click();
  await page.keyboard.type('Private example');
  await expect(page.locator('#render')).toContainText('Private example');
  await expect(page.locator('#notice')).toContainText('saved');
  await page.reload();
  await page.getByText('Temporary topology', { exact: true }).click();
  await expect(page.locator('#render')).toContainText('Private example');
  await page.getByText('Metadata and relationships').click();
  await page.locator('[data-key=description]').fill('Practice with a local topology');
  await page.locator('#save').click();
  await expect(page.locator('#notice')).toContainText('saved');
  await page.getByText('Review and publication').click();
  await page.locator('#review').click();
  await expect(page.locator('#state')).toHaveText('In review');
});
test('record an assisted lab attempt and revisit feedback', async ({ page }) => {
  await page.goto(site);
  await expect(page.locator('#rows')).toBeVisible();
  await page.locator('#labs').click();
  await page.locator('#lab').selectOption('loss');
  await page.locator('#newAttempt').click();
  await page.locator('#lab-output').fill('2');
  await page.locator('#assisted').check();
  await page.locator('#recordAttempt').click();
  await expect(page.getByText(/Output matches/).first()).toBeVisible();
  await expect(page.locator('#assisted')).toBeDisabled();
});
test('workspace rejects a mismatched host and does not serve source files', async ({ request }) => {
  for (const path of ['/.env', '/private/studio/', '/studio/server.mjs'])
    expect((await request.get(site + path)).status()).toBe(403);
  expect((await request.get(site, { headers: { Host: 'other.invalid' } })).status()).toBe(403);
});
