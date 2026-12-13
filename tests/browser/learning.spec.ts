import { test, expect } from '@playwright/test';
test('ordered course links, backlinks and planned labels', async ({ page }) => {
  await page.goto('journey/');
  await page.locator('a[href$="/courses/python-course/"]').first().click();
  await expect(page.locator('.syllabus')).toContainText('2 of 48 lessons available');
  await page.locator('.syllabus a[href$="/lessons/typed-interfaces/"]').click();
  await page.locator('a[rel=next]').click();
  await expect(page.locator('h1')).toContainText('Format a port');
  await page.goto('knowledge/python-formatted-strings/');
  await expect(page.locator('a[href$="/lessons/format-interface/"]')).toBeVisible();
});
test('domain, topic and difficulty refine full-text search', async ({ page }) => {
  await page.goto('knowledge/');
  await page.getByText('Search notes').click();
  await page.locator('dialog summary').click();
  await page.locator('[data-filter=domain]').selectOption('automation');
  await page.locator('[data-filter=topic]').selectOption('python');
  await page.locator('[data-filter=difficulty]').selectOption('Introductory');
  await page.getByRole('searchbox').fill('strings');
  await expect(page.locator('.results')).toContainText('Python formatted strings');
  await page.locator('[data-filter=difficulty]').selectOption('Advanced');
  await expect(page.getByRole('status')).toContainText('No matches');
});
