import { chromium, webkit, firefox } from '@playwright/test';
import { mkdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const [version, ...paths] = process.argv.slice(2);
const dir = 'captures/' + version;
mkdirSync(dir, { recursive: true });
const home = process.cwd() + '/.git/browser-home';
mkdirSync(home + '/Library/Application Support/Firefox/Profiles', { recursive: true });
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch({
    env: engine === firefox ? { ...process.env, HOME: home, CFFIXED_USER_HOME: home } : undefined,
    channel:
      engine === chromium && existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    for (const route of paths) {
      for (const width of [320, 375, 768, 1024, 1440]) {
        const dark = width === 375 || width === 1024;
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: dark ? 'dark' : 'light' });
        const address = route.startsWith('http://') ? route : 'http://localhost:4321/' + route;
        const response = await page.goto(address + '?screen=' + width);
        assert.equal(response.status(), 200, address);
        if (address.includes('127.0.0.1:4310')) {
          await page.waitForSelector('#rows');
          if (version === 'v04') {
            await page.click('#labs');
            await page.waitForSelector('#lab');
          }
          if (version === 'v06') {
            await page.click('#editorial');
            await page.waitForSelector('#ideas');
          }
        }
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        assert(overflow <= 1, engine.name() + ' ' + route + ' ' + width + ' overflow ' + overflow);
        if (engine === chromium && [375, 768, 1440].includes(width))
          await page.screenshot({
            path: dir + '/' + (route.replace(/[^a-zA-Z0-9]+/g, '-') || 'home') + width + '.png',
          });
      }
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), paths.length * 5, 'viewport checks passed');
  } finally {
    await browser.close();
  }
}
