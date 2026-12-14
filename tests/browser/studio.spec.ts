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
test('a stale tab exports pending metadata, Markdown and separate review notes', async ({
  page,
  context,
}) => {
  await page.goto(site);
  await expect(page.locator('#rows')).toBeVisible();
  await page.locator('#create').click();
  await page.locator('#title').fill('Concurrent recovery fixture');
  await page.locator('#start').click();
  await expect(page.locator('#state')).toHaveText('Draft');
  const other = await context.newPage();
  await other.goto(site);
  await other.getByText('Concurrent recovery fixture', { exact: true }).click();
  await expect(other.locator('#state')).toHaveText('Draft');
  await page.getByText('Metadata and relationships').click();
  await page.locator('[data-key=description]').fill('First version');
  await page.locator('#save').click();
  await expect(page.locator('#notice')).toContainText('saved');
  await other.getByText('Metadata and relationships').click();
  await other.locator('[data-key=description]').fill('Pending summary');
  await other.locator('.cm-content').click();
  await other.keyboard.type('Pending text');
  await other.getByText('Review and publication').click();
  await other.locator('#notes').fill('Personal reminder');
  await other.locator('#save').click();
  await expect(other.locator('#notice')).toContainText('Conflict');
  await other.getByText('Advanced source and recovery').click();
  const download = async (id: string) => {
    const event = other.waitForEvent('download');
    await other.locator(id).click();
    const { readFile } = await import('node:fs/promises');
    return readFile(await (await event).path(), 'utf8');
  };
  const text = await download('#download');
  expect(text).toContain('Pending summary');
  expect(text).toContain('Pending text');
  expect(text).not.toContain('Personal reminder');
  expect(await download('#download-notes')).toBe('Personal reminder');
});

test('journal suggests matching lessons and records linked course keys privately', async ({
  page,
}) => {
  await page.goto(site);
  await expect(page.locator('#rows')).toBeVisible();
  await page.locator('#journal').click();
  const field = (key: string) => page.locator('[data-key="' + key + '"]');
  await field('course').fill('python-course');
  await expect(page.locator('#study-lesson option[value="typed-interfaces"]')).toHaveCount(1);
  await expect(page.locator('#study-lesson option[value="read-ios"]')).toHaveCount(0);
  await field('lesson').fill('typed-interfaces');
  await expect(field('module')).toHaveValue('python-1');
  await expect(field('path')).toHaveValue('python-networking');
  await field('topics').fill('Disposable counter study');
  await field('notes').fill('Fixture observation');
  await page.locator('#record').click();
  await page.locator('summary').filter({ hasText: 'Disposable counter study' }).click();
  await expect(page.locator('main details[open] pre')).toContainText('typed-interfaces');
  await expect(page.locator('main details[open] pre')).toContainText('python-course');
});
