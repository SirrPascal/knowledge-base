import { chromium } from '@playwright/test';
import { existsSync, mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';

const scenes = [
  ['home', '/', 1440, 1000],
  ['home-dark', '/', 1440, 1000, true],
  ['tablet', '/', 800, 1000],
  ['mobile', '/', 390, 900],
  ['menu', '/', 390, 844],
  ['knowledge', '/knowledge/python-formatted-strings/', 1440, 980],
  ['knowledge-dark', '/knowledge/python-formatted-strings/', 1200, 900, true],
  ['lab', '/labs/basic-routing-switching/', 1344, 1080],
  ['project', '/projects/packet-tracer-lab-generator/', 1280, 970, true],
  ['search', '/', 1250, 760],
];
const draftPath = process.env.DRAFT_PREVIEW_PATH;
if (draftPath?.startsWith('/blog/')) scenes.push(['blog-draft', draftPath, 1240, 920]);
mkdirSync('captures', { recursive: true });
const browser = await chromium.launch({
  channel: existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
});
try {
  for (const [name, route, width, height, dark] of scenes) {
    const page = await browser.newPage({
      viewport: { width, height },
      colorScheme: dark ? 'dark' : 'light',
    });
    const draft = name === 'blog-draft';
    const response = await page.goto('http://localhost:' + (draft ? 4322 : 4321) + route);
    assert.equal(response.status(), 200, route);
    if (draft) await page.getByText('Draft · Private preview').waitFor();
    if (name === 'menu') await page.locator('#menu').click();
    if (name === 'search') {
      await page.keyboard.press('Control+k');
      await page.getByRole('searchbox').fill('python');
      await page.locator('.results a').first().waitFor();
    }
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: 'captures/' + name + '.png', animations: 'disabled' });
    await page.close();
    console.log(name);
  }
} finally {
  await browser.close();
}
