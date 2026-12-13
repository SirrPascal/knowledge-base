import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { registry } from '../../src/tools/registry';
test('all public example tools render and calculate without navigation', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  for (const t of registry) {
    await page.goto('tools/' + t.slug + '/');
    await expect(page.locator('#results dl')).toBeVisible();
    await page.locator('button.run').click();
    await expect(page.locator('#results dd').first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    ).toBeLessThanOrEqual(1);
  }
});
test('recover from invalid input and inspect an accessible simulation', async ({ page }) => {
  await page.goto('tools/ipv4/');
  await page.locator('[name=address]').fill('192.0.2.1/33');
  await page.getByText('Calculate', { exact: true }).click();
  await expect(page.locator('#results strong')).toBeVisible();
  await page.getByText('Reset example').click();
  await expect(page.locator('#results')).toContainText('192.0.2.64/26');
  await page.goto('tools/ethernet/');
  await expect(page.locator('#results ol')).toContainText('Known unicast');
  expect(
    (
      await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    ).violations.map((x) => x.id),
  ).toEqual([]);
  await page.getByText('Clear table').click();
  await expect(page.locator('#feedback')).toContainText('cleared');
});
