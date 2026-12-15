import { test, expect } from '@playwright/test';
test('scene and camera controls preserve device, event, and packet inspection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('protocol-explorer/#http/3/3');
  await page.getByRole('button', { name: /Inspect device Access switch/ }).click();
  for (const style of ['cyber', 'engineering', 'sketch']) {
    await page.locator('#scene-style').selectOption(style);
    await expect(page.locator('#device-inspector')).toContainText('Source MACs learned');
    await expect(page.locator('#packet-detail')).toContainText('Packet 3');
    await expect(page).toHaveURL(/#http\/3\/3$/);
  }
  await page.locator('#scene-angle').selectOption('top');
  await page.locator('#scene-labels').uncheck();
  await expect(page.locator('#network-view .device-name').first()).toBeHidden();
  await page.getByLabel('Scrub lesson timeline').fill('0');
  await expect(page.locator('#device-inspector')).toContainText('No source MAC observed');
});
test('explicit 3D selection lazily loads equipment and retains the HTTP packet', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const assets: string[] = [];
  page.on('request', (r) => {
    if (r.url().endsWith('.gltf')) assets.push(r.url());
  });
  await page.goto('protocol-explorer/#http/3/3');
  expect(assets).toHaveLength(0);
  await page.locator('#scene-style').selectOption('lab');
  await expect(page.locator('#lab-gl button')).toHaveCount(4, { timeout: 15000 });
  await expect(page.locator('#lab-gl canvas')).toBeVisible();
  await page.locator('#lab-gl button').filter({ hasText: 'Web server' }).click();
  await expect(page.locator('#device-inspector')).toContainText('SYN-RECEIVED');
  await page.locator('#scene-style').selectOption('engineering');
  await expect(page.locator('#device-inspector')).toContainText('Web server');
  await expect(page).toHaveURL(/#http\/3\/3$/);
  expect(assets).toHaveLength(4);
});
test('missing WebGL falls back to selectable SVG devices', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: any[]
    ) {
      if (kind === 'webgl2') return null;
      return get.apply(this, [kind, ...args] as any);
    } as typeof get;
  });
  await page.goto('protocol-explorer/#http/2/1');
  await page.locator('#scene-style').selectOption('lab');
  await expect(page.locator('#scene-style')).toHaveValue('engineering');
  await expect(page.locator('#workspace-status')).toContainText('Blueprint');
  await expect(page).toHaveURL(/#http\/2\/1$/);
});
