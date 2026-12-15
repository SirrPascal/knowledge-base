import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('protocol catalog filters and links to a working lesson', async ({ page }) => {
  await page.goto('protocols/');
  await page.getByLabel('Find a protocol').fill('tcp');
  await expect(page.locator('[data-entry]:visible')).toHaveCount(1);
  await page.getByLabel('Layer', { exact: true }).selectOption('Link');
  await expect(page.getByRole('status')).toContainText('No protocols');
});
test('TCP playback, validation, inspection and reset', async ({ page }) => {
  await page.goto('protocols/tcp/');
  await page.getByLabel('Scenario', { exact: true }).selectOption('failure');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('[data-step]')).toContainText('SYN retransmission');
  await page.getByText('Sequence number: 1000', { exact: true }).click();
  await expect(
    page.getByText('32-bit position in the byte stream.', { exact: false }),
  ).toBeVisible();
  await page.getByLabel('Initial sequence number').fill('-1');
  await expect(page.getByRole('alert')).toContainText('integer');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeDisabled();
  await page.getByLabel('Initial sequence number').fill('4294967295');
  await page.getByLabel('Playback speed').selectOption('300');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('[data-step]')).toContainText('Step 4');
  await page.getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(page.locator('[data-step]')).toContainText('Step 3');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('[data-step]')).toContainText('Step 1');
  await page.getByLabel('Playback speed').selectOption('1500');
  await page.getByRole('button', { name: 'Play', exact: true }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.locator('[data-protocol]')).toHaveAttribute('data-playing', 'false');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  expect(
    await page.locator('.diagram circle').evaluate((e) => getComputedStyle(e).animationName),
  ).toBe('none');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
});
test('ARP failure, responsive themes and accessibility', async ({ page }) => {
  await page.goto('protocols/arp/');
  await page.getByLabel('Scenario', { exact: true }).selectOption('failure');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('[data-state]')).toContainText('unresolved');
  await page.getByLabel('Scenario', { exact: true }).selectOption('normal');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByText('Opcode: 2', { exact: true }).click();
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
    for (const width of [390, 800, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: `captures/protocols/${width}-${theme}.png`, fullPage: true });
    }
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});
