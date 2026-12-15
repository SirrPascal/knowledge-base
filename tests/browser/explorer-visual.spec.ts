import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { scenarios } from '../../src/explorer/scenarios';
const openLab = async (page: Page) =>
  page.getByRole('button', { name: 'Practice lab', exact: true }).click();
test('timeline scrubbing, direction, broadcast fan-out and frozen animation phase', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('protocol-explorer/#arp/1/1');
  await expect(page.locator('#network-view .packet-mover')).toHaveCount(2);
  await expect(page.locator('#network-view [data-device="desktop"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.waitForTimeout(180);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await page
    .locator('#network-view .packet-mover')
    .first()
    .getAttribute('transform');
  expect(paused).not.toBe('translate(100 190)');
  await page.waitForTimeout(150);
  expect(await page.locator('#network-view .packet-mover').first().getAttribute('transform')).toBe(
    paused,
  );
  await page.getByRole('button', { name: 'Sequence', exact: true }).click();
  await page.getByRole('button', { name: 'Network', exact: true }).click();
  expect(await page.locator('#network-view .packet-mover').first().getAttribute('transform')).toBe(
    paused,
  );
  await page.getByLabel('Scrub lesson timeline').fill('1');
  await expect(page.locator('#network-view .packet-mover')).toHaveCount(1);
  await expect(page.locator('#visual-lens')).toContainText('02:00:00:00:00:20');
  await expect(page.locator('#packet-detail')).toContainText('Packet 2');
  await page.goto('protocol-explorer/#http/1/0');
  await page.getByLabel('Scrub lesson timeline').fill('8');
  await expect(page.locator('#packet-detail')).toContainText('Local lesson stage');
  await page.getByRole('button', { name: 'Previous packet', exact: true }).click();
  await expect(page.locator('#packet-detail')).toContainText('Packet 7');
});
test('serialized field highlighting and real PCAP download', async ({ page }) => {
  await page.goto('protocol-explorer/#tcp/1/1');
  await page.getByText('Header field highlighting', { exact: true }).click();
  await page.getByRole('button', { name: 'TCP sequence', exact: true }).click();
  await expect(page.locator('.byte-selection')).toHaveText('TCP sequence: bytes 38–41 (4 bytes).');
  await expect(page.locator('[data-hex] .byte-selected')).toHaveCount(4);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export PCAP', exact: true }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('synthetic-tcp.pcap');
  const stream = await file.createReadStream(),
    chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(chunk);
  const bytes = Buffer.concat(chunks);
  expect(bytes.readUInt32LE(0)).toBe(0xa1b2c3d4);
  expect(bytes.readUInt32LE(20)).toBe(1);
  expect(bytes.readUInt32LE(32)).toBe(60);
  expect(bytes.length).toBe(24 + 3 * (16 + 60));
  await page.goto('protocol-explorer/#tls/1/1');
  await expect(page.getByRole('button', { name: 'Export PCAP', exact: true })).toBeDisabled();
});
test('all failure branches load, deep-link, reject wrong correction and restore the base trace', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const s of scenarios) {
    await page.goto(`protocol-explorer/#${s.lessons[0]}/1/1/${s.id}`);
    await expect(page.locator('#scenario-status')).toContainText(s.symptom);
    await page.getByLabel('Scrub lesson timeline').press('End');
    await page.reload();
    await expect(page.locator('#scenario-status')).toContainText(s.title);
    await expect(page.getByRole('button', { name: 'Export PCAP', exact: true })).toBeDisabled();
    await openLab(page);
    await page.getByLabel('Choose a simulated correction').selectOption('wrong');
    await page.getByRole('button', { name: 'Apply correction', exact: true }).click();
    await expect(page.locator('#correction-feedback')).toContainText('does not address');
    await page.getByLabel('Choose a simulated correction').selectOption('correct');
    await page.getByRole('button', { name: 'Apply correction', exact: true }).click();
    await expect(page.locator('#correction-feedback')).toContainText(
      'successful base trace is restored',
    );
    expect(new URL(page.url()).hash).not.toContain(s.id);
    await page.getByRole('button', { name: 'Return to workspace', exact: true }).click();
  }
});
test('VoIP lab has distinct devices and registration, TURN and bidirectional media steps', async ({
  page,
}) => {
  await page.goto('protocol-explorer/#sip/1/1');
  await openLab(page);
  await page.getByRole('button', { name: 'Open composite VoIP lab', exact: true }).click();
  await expect(page.locator('#lesson-heading')).toContainText('Office to cloud');
  for (const kind of ['phone', 'laptop', 'mobile', 'firewall', 'cloud'])
    await expect(page.locator(`#network-view [data-device="${kind}"]`)).toHaveCount(1);
  await openLab(page);
  await page.getByLabel('Scenario for this lesson').selectOption('voip-one-way');
  await page.getByRole('button', { name: 'Return to workspace', exact: true }).click();
  await page.getByLabel('Scrub lesson timeline').fill('12');
  await expect(page.locator('#packet-detail')).toContainText('drops it on the return path');
  await expect(page.locator('#visual-lens')).toContainText('Firewall drops');
  await expect(page.locator('#overview-body')).toContainText('drops it on the return path');
});
test('local visual walkthrough captions, transcript, playback and no third-party media', async ({
  page,
}) => {
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('protocol-explorer/#tcp/1/1');
  await page.getByRole('button', { name: 'Visual walkthrough', exact: true }).click();
  await expect(page.locator('#media-canvas svg')).toBeVisible();
  await expect(page.locator('#media-dialog')).toContainText('No prerecorded video is required');
  await page.getByText('Walkthrough transcript', { exact: true }).click();
  await expect(page.locator('#media-transcript li')).toHaveCount(3);
  await page.getByRole('button', { name: 'Next event', exact: true }).click();
  await expect(page.locator('#media-caption')).toContainText('SYN, ACK');
  await page.getByRole('button', { name: 'Play walkthrough', exact: true }).click();
  await page.waitForTimeout(120);
  await page.getByRole('button', { name: 'Pause walkthrough', exact: true }).click();
  await expect(page.locator('#explorer')).toHaveAttribute('data-playing', 'false');
  await page.getByRole('button', { name: 'Close walkthrough', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Visual walkthrough', exact: true })).toBeFocused();
  expect(requests.filter((url) => /^https?:/.test(url) && !url.includes('127.0.0.1'))).toEqual([]);
  await page.goto('protocol-explorer/#http/1/0');
  await page.getByRole('button', { name: 'Visual walkthrough', exact: true }).click();
  await page.getByText('Walkthrough transcript', { exact: true }).click();
  await expect(page.locator('#media-transcript li')).toHaveCount(9);
  await expect(page.locator('#media-transcript')).toContainText('TCP connection setup begins');
});
test('visual labs remain accessible at phone, tablet and desktop sizes in both themes', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'])
    for (const width of [390, 800, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('protocol-explorer/#voip-lab/13/13/voip-one-way');
      await page.reload();
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.getByRole('button', { name: 'Reset', exact: true }).click();
      await page.getByLabel('Scrub lesson timeline').fill('12');
      const before = await page.locator('#network-view .packet-mover').getAttribute('transform');
      await page.getByRole('button', { name: 'Play', exact: true }).click();
      await page.waitForTimeout(100);
      await page.getByRole('button', { name: 'Pause', exact: true }).click();
      expect(await page.locator('#network-view .packet-mover').getAttribute('transform')).toBe(
        before,
      );
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await page.screenshot({
        path: `captures/explorer/visual-${width}-${theme}.png`,
        fullPage: true,
      });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await openLab(page);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.keyboard.press('Escape');
    }
});

test('malformed stage hashes recover to a valid event without client errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('protocol-explorer/#http/1.5/999');
  await expect(page.locator('#step-status')).toContainText('Stage 1/5');
  await page.evaluate(() => (location.hash = 'tcp/-9/NaN'));
  await expect(page.locator('#step-status')).toContainText('Stage 1/3');
  await page.evaluate(() => (location.hash = 'unknown/500/3'));
  await expect(page.locator('#step-status')).toContainText('Stage 1/3');
  expect(errors).toEqual([]);
});
