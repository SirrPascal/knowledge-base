import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { lessons } from '../../src/explorer/catalog';
test('all 53 lessons load actual stages and inspectable records in both modes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('protocol-explorer/');
  for (const l of lessons) {
    await page.evaluate((id) => (location.hash = `${id}/1/0`), l.id);
    await expect(page.locator('#lesson-heading')).toContainText(l.fullName);
    const last = l.packets.at(-1)!;
    await page
      .getByRole('button', { name: `Inspect packet ${last.id}: ${last.info}`, exact: true })
      .click();
    await expect(page.locator('#step-status')).toContainText(`Packet ${last.id}/`);
    await expect(page.locator('#packet-detail')).toContainText(last.explanation);
    await page.getByRole('button', { name: 'Sequence', exact: true }).click();
    await expect(page.locator('#sequence-view')).toBeVisible();
    await page.getByRole('button', { name: 'Network', exact: true }).click();
    await expect(page.locator('#network-view')).toBeVisible();
  }
});
test('HTTP synchronization, filtering, comparison, playback and local rendering stage', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('protocol-explorer/#http/1/0');
  await expect(page.locator('#step-status')).toContainText('Client request');
  await page.getByRole('button', { name: 'Inspect packet 3: SYN', exact: true }).click();
  await expect(page.locator('#overview-body')).toContainText('TCP connection');
  await expect(page.locator('#packet-detail')).toContainText('Capture length: 60 bytes');
  await page.getByText('Hexadecimal bytes', { exact: true }).click();
  await expect(page.locator('#packet-detail pre').first()).toContainText('0000');
  await page.getByText('Hexadecimal bytes', { exact: true }).click();
  await page.getByLabel('Compare selected packet with').selectOption('3');
  await expect(page.locator('#packet-detail')).toContainText('Compare #3 with #4');
  await expect(page.locator('#packet-detail')).toContainText('7000');
  await page.getByLabel('Filter packets by protocol').selectOption('DNS');
  await expect(page.locator('#packet-rows tr')).toHaveCount(2);
  await page.getByLabel('Filter packets by protocol').selectOption('');
  await page.getByRole('button', { name: 'Sequence', exact: true }).click();
  await page.getByRole('button', { name: 'Select sequence packet 5: ACK', exact: true }).click();
  await expect(page.locator('#step-status')).toContainText('Packet 5/7');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByLabel('Playback speed').selectOption('400');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.locator('#step-status')).toContainText('Page rendering', { timeout: 7000 });
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await expect(page.locator('#packet-detail')).toContainText('No packet');
});
test('command search, category filters, deep links and explicit persistent progress', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('protocol-explorer/#tcp/1/1');
  await page.getByRole('button', { name: 'Core 19', exact: true }).click();
  await expect(page.locator('.lesson-entry')).toHaveCount(19);
  await page.keyboard.press('Control+k');
  await page.getByLabel('Search all lessons').fill('IKE_AUTH');
  await page.locator('#command-results button').first().click();
  await expect(page.locator('#lesson-heading')).toContainText('Internet Key Exchange');
  await page.getByRole('button', { name: 'Mark stage reviewed', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Stage reviewed ✓', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reset learning progress', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Stage reviewed ✓', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reset learning progress', exact: true }).click();
  await page.getByRole('button', { name: 'Reset progress', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Mark stage reviewed', exact: true }),
  ).toBeVisible();
});
test('responsive workspace, themes, keyboard focus and reduced motion', async ({ page }) => {
  for (const theme of ['light', 'dark'])
    for (const width of [390, 800, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('protocol-explorer/#http/3/3');
      await page.reload();
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.getByRole('button', { name: 'Play', exact: true }).focus();
      await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeFocused();
      await page.keyboard.press('Enter');
      await page.getByRole('button', { name: 'Pause', exact: true }).click();
      expect(await page.locator('#network-view animate').count()).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({ path: `captures/explorer/${width}-${theme}.png`, fullPage: true });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
});

test('new lessons are discoverable through global search and related learning links', async ({
  page,
}) => {
  await page.goto('./');
  await page.locator('#open-search').click();
  await page.getByLabel('Search content').fill('VXLAN');
  await page.locator('#search a[href$="#vxlan/1/1"]').first().click();
  await expect(page.locator('#lesson-heading')).toContainText('VXLAN');
  await page.locator('#learning-open').click();
  await page.getByRole('link', { name: 'Explore BGP EVPN', exact: true }).click();
  await expect(page.locator('#lesson-heading')).toContainText('BGP EVPN');
  await page.locator('#learning-open').click();
  await page.getByRole('link', { name: 'Route target mismatch' }).click();
  await expect(page.locator('#scenario-status')).toContainText('tenant table stays empty');
  await expect(page.getByRole('button', { name: /Practice mode/ })).toBeDisabled();
});

test('LLDP refreshes the neighbor table and highlights the serialized TTL', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('protocol-explorer/#lldp/1/1');
  await page.getByRole('button', { name: /Inspect device Switch B/ }).click();
  await expect(page.locator('#device-inspector')).toContainText('expires at 120 s');
  await page.getByLabel('Scrub lesson timeline').press('End');
  await expect(page.locator('#device-inspector')).toContainText('expires at 150 s');
  await page.getByText('Header field highlighting', { exact: true }).click();
  await page.getByRole('button', { name: 'LLDP TTL TLV' }).click();
  await expect(page.locator('.byte-selection')).toContainText('bytes 33–36');
  await expect(page.locator('#export-pcap')).toBeEnabled();
  await page.goto('protocol-explorer/#lldp/4/0/lldp-expiry');
  await expect(page.locator('#device-inspector')).toContainText('Expired');
  await expect(page.locator('#export-pcap')).toBeDisabled();
});

test('telemetry inspection remains keyboard accessible across display sizes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('protocol-explorer/#gnmi/1/1');
  for (const theme of ['light', 'dark'])
    for (const width of [390, 800, 1440]) {
      await page.setViewportSize({ width, height: 970 });
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      const scrub = page.getByLabel('Scrub lesson timeline');
      await scrub.press('End');
      await expect(scrub).toBeFocused();
      await expect(page.locator('#packet-detail')).toContainText('15,000');
      await scrub.press('Home');
      await expect(page.locator('#packet-detail')).toContainText('in-octets');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({ path: `captures/explorer/gnmi-${width}-${theme}.png` });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    }
});
