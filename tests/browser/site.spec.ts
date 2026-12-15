import { test, expect } from '@playwright/test';
import { readFileSync, globSync } from 'node:fs';
import { parse } from 'yaml';
import profile from '../../src/config/profile.json' with { type: 'json' };
import { AxeBuilder } from '@axe-core/playwright';

test('missing pages return a real 404 with a route back home', async ({ page }) => {
  const response = await page.goto('missing-public-page/');
  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('Page not found');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex,nofollow');
  await page.getByRole('link', { name: 'Return to the Engineering Hub' }).click();
  await expect(page.locator('main .headline')).toHaveText(profile.headline);
});

test('navigate from a topic to a note, exercise, case study and tag', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('main .headline')).toHaveText(profile.headline);
  for (const { url } of profile.profiles)
    await expect(page.locator('main a[rel=me][href="' + url + '"]')).toBeVisible();
  await page.getByText('Explore knowledge').click();
  await page.getByRole('link', { name: 'Network Engineering', exact: true }).click();
  await page.getByText('Routing and Switching', { exact: true }).first().click();
  await page.getByText('Introduction to Cisco IOS and CLI', { exact: true }).click();
  await page.locator('.rail a').first().click();
  await expect(page).toHaveURL(/#read-the-prompt-first/);
  await page.getByText('Basic Cisco routing and switching laboratory', { exact: true }).click();
  await expect(page.locator('.prose img')).toBeVisible();
  await page.getByText('Packet Tracer Lab Generator', { exact: true }).click();
  await expect(page.getByText('Unresolved')).toHaveCount(2);
  await page.getByText('#automation').click();
  await expect(page.locator('h1')).toHaveText('#automation');
});
test('search keyboard, full text, filtering, empty state and drafts', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox');
  await expect(search).toBeFocused();
  await search.fill('prototype');
  await expect(page.locator('.results')).toContainText('Packet Tracer');
  await search.fill('python');
  await page.getByRole('combobox').selectOption('Projects');
  await expect(page.locator('.results small').first()).toHaveText('Projects');
  await expect(page.locator('.results')).toContainText('Python Network Engineering Toolkit');
  await expect(page.locator('.results a')).not.toContainText([
    'Introduction to Python variables and data types',
  ]);
  await page.getByRole('combobox').selectOption('');
  await search.fill('qqnonsenseqq');
  await expect(page.getByRole('status')).toContainText('No matches');
  await search.fill('fractional');
  await page.locator('.results a').first().click();
  await expect(page.locator('h1')).toHaveText('Data types and formatted strings');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toBeHidden();
  await expect(page.locator('#open-search')).toBeFocused();
});
test('theme persistence, MDX, code copy and link copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write', 'clipboard-read']);
  await page.goto('knowledge/python-variables/');
  await page.getByRole('button', { name: 'Toggle dark mode' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Copy', exact: true }).first().click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('received_bytes');
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toEqual(page.url());
  await expect(page.getByText('Share on LinkedIn')).toHaveAttribute('href', /linkedin.com.*url=/);
  await page.goto('labs/interface-analyser/');
  await expect(page.locator('.katex-display')).toBeVisible();
});
test('mobile menu and documentation disclosures', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route(/\.woff2$/, (route) => route.abort());
  await page.goto('./');
  await page.evaluate(() => document.fonts.ready);
  const lines = await page
    .locator('h1')
    .evaluate(
      (el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight),
    );
  expect(lines).toBeLessThan(1.1);
  await page.unroute(/\.woff2$/);
  await page.reload();
  await page.locator('#menu').click();
  await page.locator('#nav summary').filter({ hasText: 'Learn' }).click();
  await page.getByRole('navigation', { name: 'Main' }).getByText('Knowledge').click();
  await page.getByRole('link', { name: 'Python', exact: true }).click();
  await page.getByText('Python formatted strings', { exact: true }).click();
  await page.getByText('Knowledge navigation').click();
  await expect(page.locator('details .note-link[aria-current]')).toBeVisible();
  await page.getByText('On this page', { exact: true }).first().click();
  await page.locator('details a[href="#literal-braces"]').click();
  await expect(page).toHaveURL(/#literal-braces/);
});
test('draft articles absent in public responses', async ({ page, request }) => {
  const home = (await page.goto('./'))!.url();
  const indexed = await page.evaluate(async (url) => {
    const index = await import(url);
    const hits = await index.search(null);
    return Promise.all(
      hits.results.map(async (hit: { data: () => Promise<unknown> }) =>
        JSON.stringify(await hit.data()),
      ),
    );
  }, home + 'pagefind/pagefind.js');
  expect(indexed.length).toBeGreaterThan(0);
  const dataSet = indexed.join('\n');
  expect(
    /STUDIO_PRIVATE_?SENTINEL|hiddenmetadatafixture|private\/studio\/|HUB_GNS_AUTH|HUB_GENERATOR/i.test(
      dataSet,
    ),
  ).toBe(false);
  await page.goto('blog/');
  for (const file of globSync('src/content/blog/**/*.{md,mdx}')) {
    const data = parse(readFileSync(file, 'utf8').split(/^---\s*$/m)[1]!);
    if (!data.draft && (!data.visibility || data.visibility === 'public')) continue;
    expect(dataSet.includes('/blog/' + data.slug + '/') || dataSet.includes(data.title)).toBe(
      false,
    );
    await expect(page.locator('main')).not.toContainText(data.title);
    expect((await request.get('blog/' + data.slug + '/')).status()).toBe(404);
    await page.locator('#open-search').click();
    await page.getByRole('searchbox').fill(data.title);
    await expect(page.getByRole('status')).toHaveText(/matches|results?|Top 40/);
    await expect(page.locator('.results')).not.toContainText(data.title);
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog')).toBeHidden();
    await expect(page.locator('#open-search')).toBeFocused();
  }
  expect(await (await request.get('local-search.json')).json()).toEqual([]);
});
const routes = [
  './',
  'knowledge/',
  'knowledge/domains/telecommunications/',
  'knowledge/python-formatted-strings/',
  'labs/basic-routing-switching/',
  'projects/packet-tracer-lab-generator/',
  'journey/',
  'labs/',
  'projects/',
  'blog/',
  'resources/',
  'about/',
  'contact/',
];
for (const width of [320, 390, 800, 1080, 1440])
  test('no viewport overflow at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      if (route === './') {
        const lines = await page
          .locator('h1')
          .evaluate(
            (el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight),
          );
        expect(lines).toBeLessThan(1.1);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        route,
      ).toBeLessThanOrEqual(width);
    }
  });
for (const colorScheme of ['light', 'dark'] as const)
  test('automated WCAG checks in ' + colorScheme, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const issues = [];
    for (const route of [
      './',
      'knowledge/python-formatted-strings/',
      'labs/basic-routing-switching/',
      'projects/packet-tracer-lab-generator/',
      'blog/',
      'journey/',
    ]) {
      await page.goto(route);
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      for (const v of violations)
        issues.push({
          route,
          rule: v.id,
          first: v.nodes[0]?.failureSummary,
          target: v.nodes[0]?.target,
        });
    }
    expect(issues).toEqual([]);
  });
