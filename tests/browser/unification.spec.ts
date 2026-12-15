import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the learning path becomes actionable only after the workspace loads', async ({ page }) => {
  const scripts = Promise.withResolvers<void>();
  await page.route('**/_astro/*.js', async (route) => {
    await scripts.promise;
    await route.continue();
  });
  const button = page.locator('#learning-open');
  try {
    await page.goto('protocol-explorer/#arp/1/1', { waitUntil: 'commit' });
    await expect(button).toBeAttached();
    await expect(button).toBeHidden();
  } finally {
    scripts.resolve();
  }
  await button.click();
  await expect(page.locator('#linked-learning')).toBeVisible();
});

test('find ARP by type, open its workspace, experiment and revisit the saved scenario', async ({
  page,
  baseURL,
}) => {
  await page.goto('./');
  await page.locator('#open-search').click();
  await page.getByLabel('Search content').fill('ARP');
  const results = page.locator('#search a');
  for (const type of ['Interactive lesson', 'Protocol guide', 'Scenario', 'Tools'])
    await expect(results.locator('small').filter({ hasText: type }).first()).toBeVisible();
  const interactive = results.filter({ hasText: 'Interactive lesson' }).first();
  expect(await interactive.evaluate((link) => (link as HTMLAnchorElement).href)).toBe(
    new URL('protocol-explorer/#arp/1/1', baseURL).href,
  );
  await results.filter({ hasText: 'Protocol guide' }).click();
  await expect(page).toHaveURL(new URL('protocols/arp/', baseURL).href);
  const path = page.getByRole('navigation', { name: 'ARP learning path' });
  await path.getByText('Watch the ARP exchange').click();
  await page.locator('#learning-open').click();
  await page.locator('dialog[open]').getByText('Wrong next-hop address').click();
  await expect(page).toHaveURL(/#arp\/1\/1\/wrong-neighbor$/);
  await page.locator('#learning-open').click({ timeout: 3000 });
  await page.locator('dialog[open]').getByText('ARP visualizer').click();
  await expect(page.locator('#results')).toContainText('resolve the gateway');
  await page.getByLabel('IP destination').fill('192.0.2.90');
  await page.getByRole('button', { name: 'Replay' }).click();
  await expect(page.locator('#results')).toContainText('resolve the destination');
  await path.getByText('Basic Cisco routing and switching laboratory').click();
  await path.getByText('Review · Structured troubleshooting methodology').click();
  await path.getByText('Read the ARP guide').click();
  await expect(page).toHaveURL(new URL('protocols/arp/', baseURL).href);
  await page.goto('protocol-explorer/');
  await expect(page).toHaveURL(/#arp\/1\/1\/wrong-neighbor$/);
  await page.goto('protocol-explorer/#tcp/1/1');
  await expect(page.locator('#lesson-heading')).toContainText('TCP');
});
test('profile identity, credentials and dated writing are discoverable', async ({ page }) => {
  await page.goto('about/');
  const person = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText());
  expect(person.sameAs).toContain('https://www.linkedin.com/in/pascal-gathungu-b2a784262/');
  await expect(page.locator('.credentials li')).toHaveCount(12);
  await expect(page.getByRole('link', { name: /Verify credential/ })).toHaveCount(6);
  await page.goto('journey/');
  await page.locator('.timeline').getByText('AWS Certified Cloud Practitioner').click();
  await expect(page.locator('.credentials li:target')).toContainText(
    'AWS Certified Cloud Practitioner',
  );
  await expect(page.locator('main')).toContainText('Adrian Kenya');
  await page.goto('blog/archive/');
  await page.getByRole('link', { name: /Variable-Length Subnet Masking/ }).click();
  await expect(
    page.getByRole('link', { name: 'Read the original article on LinkedIn' }),
  ).toHaveAttribute('href', /linkedin.com\/pulse/);
  await page.goto('lessons/read-ios/');
  await page.setViewportSize({ width: 1440, height: 900 });
  const learn = page.locator('#nav summary').filter({ hasText: 'Learn' });
  await learn.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#nav a[aria-current="location"]')).toHaveText('Courses');
  await page.keyboard.press('Escape');
  await expect(learn).toBeFocused();
  for (const theme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto('about/');
    expect(
      (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
        .violations,
    ).toEqual([]);
  }
});
