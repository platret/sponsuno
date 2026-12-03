import { expect, test, type Page } from '@playwright/test';

// Browser smoke tests of the built site (`npm run build`, then `npm run test:e2e`). Few and stable on purpose: no
// screenshots, no animation timing, no copy (content.ts changes often); structure, ids and behaviour only.

/** Collects console errors and uncaught exceptions of a page. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Never let a test reach a real waitlist endpoint (a build with VITE_WAITLIST_ENDPOINT would post to it). */
async function blockExternalRequests(page: Page) {
  await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/]|localhost[:/])/, (route) =>
    route.request().method() === 'GET' ? route.abort() : route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
}

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test('homepage loads without console errors and shows its H1', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(errors).toEqual([]);
});

test('every header nav link leads to a landing page section', async ({ page }) => {
  // Since 2026-11-25 the nav holds only landing page anchors (content.ts → nav): each target exists once, and a click
  // keeps the page, sets the hash and brings the section into view.
  await page.goto('/');
  const links = page.locator('.site-header nav a');
  const hrefs = await links.evaluateAll((els) => els.map((el) => el.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThan(0);
  for (const [i, href] of hrefs.entries()) {
    await test.step(href, async () => {
      expect(href).toMatch(/^#[a-z-]+$/);
      await expect(page.locator(href)).toHaveCount(1);
      const errors = trackErrors(page);
      await links.nth(i).click();
      await expect(page).toHaveURL((url) => url.pathname === '/' && url.hash === href);
      await expect(page.locator(href)).toBeInViewport();
      expect(errors).toEqual([]);
    });
  }
});

test('the desktop header marks the section in view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const paths = page.locator('.site-header .main-nav a[href="#problem"]');
  await expect(paths).not.toHaveAttribute('aria-current', 'location');
  await paths.click();
  await expect(page).toHaveURL(/#problem$/);
  await expect(paths).toHaveAttribute('aria-current', 'location');
});

test('pages download only their preloaded font files (the core subsets)', async ({ page }) => {
  // src/styles/fonts.css: each face has a core file (preloaded) and an extra file for characters the site's own text
  // does not use; scripts/check-dist.mjs checks the text, this checks what the browser actually fetches.
  for (const path of ['/', '/datenschutz/', '/impressum/']) {
    await test.step(path, async () => {
      const fonts: string[] = [];
      const onRequest = (request: { resourceType(): string; url(): string }) => {
        if (request.resourceType() === 'font') fonts.push(new URL(request.url()).pathname);
      };
      page.on('request', onRequest);
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      page.off('request', onRequest);
      const preloads = await page.locator('link[rel="preload"][as="font"]').evaluateAll((els) =>
        els.map((el) => new URL((el as HTMLLinkElement).href).pathname));
      expect(fonts.every((f) => !f.includes('-extra-'))).toBe(true);
      // Every preloaded file is used; besides them a page may fetch Unbounded 500 (Titel 3, below the first screen)
      for (const file of preloads) expect(fonts).toContain(file);
      expect(new Set(fonts).size).toBeLessThanOrEqual(4);
    });
  }
});

test('the first screen includes both hero actions on laptop and phone', async ({ page }) => {
  for (const viewport of [{ width: 1280, height: 720 }, { width: 390, height: 844 }, { width: 320, height: 640 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const actions = page.locator('#top .hero-action');
    await expect(actions).toHaveCount(2);
    for (const action of await actions.all()) await expect(action).toBeInViewport({ ratio: 1 });
  }
});

test('both hero paths and the four audience links select their waitlist role', async ({ page }) => {
  await page.goto('/');
  await page.locator('#warteliste button[type="submit"]:enabled').waitFor({ state: 'attached' });
  const roles = page.locator('#warteliste input[name="rolle"]');
  await expect(roles.and(page.locator('[value="athlete"]'))).toBeChecked();
  const groups = [
    { links: page.locator('#top .hero-action'), values: ['athlete', 'sponsor'] },
    { links: page.locator('#problem .path-links a'), values: ['athlete', 'sportverein', 'kulturverein', 'sponsor'] },
  ];
  for (const { links, values } of groups) {
    await expect(links).toHaveCount(values.length);
    for (const [index, value] of values.entries()) {
      await links.nth(index).click();
      await expect(page).toHaveURL(/#warteliste$/);
      await expect(roles.and(page.locator('[value="' + value + '"]'))).toBeChecked();
    }
  }
});

test('the editorial photos render in AVIF and link to their credits', async ({ page }) => {
  await page.goto('/');
  const images = page.locator('#top picture img, #fuer-wen picture img');
  await expect(images).toHaveCount(3);
  for (const img of await images.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth > 0 && el.currentSrc.endsWith('.avif'))).toBe(true);
  }
  await page.locator('footer a[href$="impressum/#urheberrecht"]').click();
  await expect(page.locator('#urheberrecht')).toBeVisible();
  await expect(page.getByText('Anastasia Shuraeva', { exact: false })).toBeVisible();
});

test('waitlist form rejects an invalid e-mail and accepts a valid one', async ({ page }) => {
  await blockExternalRequests(page);
  await page.goto('/#warteliste');
  const section = page.locator('#warteliste');
  const email = section.locator('#wl-email');
  const submit = section.locator('button[type="submit"]');

  await email.fill('keine-adresse');
  await submit.click(); // waits until hydration enables the button
  await expect(section.locator('#wl-error')).toBeVisible();
  await expect(section.locator('#wl-error')).not.toBeEmpty();
  await expect(email).toHaveAttribute('aria-invalid', 'true');

  await email.fill('name@beispiel.ch');
  await submit.click();
  await expect(section.getByRole('status')).toBeVisible();
  await expect(section.locator('form')).toHaveCount(0);
});

test('?rolle=sponsor preselects the sponsor role and is removed from the address', async ({ page }) => {
  await page.goto('/?rolle=sponsor#warteliste');
  await expect(page.locator('#warteliste input[name="rolle"][value="sponsor"]')).toBeChecked();
  await expect(page).not.toHaveURL(/rolle=/);
});

test('the waitlist confirmation page (Brevo redirect target) shows its H1 and stays out of search', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/warteliste/bestaetigt/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('an old section link (/#kosten) leads to the FAQ, which holds the cost question', async ({ page }) => {
  await page.goto('/#kosten');
  await expect(page).toHaveURL(/\/#fragen$/);
  await expect(page.locator('#fragen')).toBeAttached();
});

test('a dark system setting still shows the one light theme', async ({ page }) => {
  const look = () => page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return { scheme: root.colorScheme, bg: root.getPropertyValue('--bg').trim(), body: getComputedStyle(document.body).backgroundColor };
  });
  for (const path of ['/', '/impressum/']) {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(path);
    const light = await look();
    await page.emulateMedia({ colorScheme: 'dark' });
    expect(await look(), path).toEqual(light);
    expect(light.scheme, path).toBe('light');
  }
});

test.describe('phone viewport (390 × 844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the mobile menu moves focus and links into the page', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const toggle = page.locator('.menu-toggle');
    await toggle.click();
    const nav = page.getByRole('navigation', { name: 'Menü', exact: true });
    const first = nav.getByRole('link', { name: 'Für wen', exact: true });
    await expect(first).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(toggle).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(nav).toBeHidden();
    await toggle.click();
    await first.click();
    await expect(page).toHaveURL(/#problem$/);
    await expect(nav).toBeHidden();
    await expect(page.locator('#problem')).toBeInViewport();
  });

  for (const path of ['/', '/datenschutz/', '/impressum/']) {
    test(`${path} has no horizontal overflow`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      expect(await horizontalOverflow(page), 'overflow at the top').toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      expect(await horizontalOverflow(page), 'overflow at the bottom').toBeLessThanOrEqual(0);
    });
  }
});

test.describe('prefers-reduced-motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('homepage shows its content without motion', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('html')).not.toHaveClass(/(^|\s)motion(\s|$)/);
    await page.locator('#warteliste').scrollIntoViewIfNeeded();
    await expect(page.locator('#warteliste h2')).toBeVisible();
    // Reveal start states (opacity 0) apply only under html.motion: every rendered reveal is in its final state
    const hidden = await page.locator('[data-reveal]').evaluateAll((els) =>
      els.filter((el) => el.getClientRects().length > 0 && getComputedStyle(el).opacity !== '1').length);
    expect(hidden).toBe(0);
  });
});

test.describe('statistics (Umami, src/lib/analytics.ts)', () => {
  type Recorded = [string, Record<string, string> | null][];
  /** Stands in for the tracker: records every event instead of sending it */
  async function recordEvents(page: Page) {
    await page.addInitScript(() => {
      const w = window as unknown as { __events: unknown[]; umami: { track: (n: string, d?: unknown) => void } };
      w.__events = [];
      w.umami = { track: (name, data) => { w.__events.push([name, data ?? null]); } };
    });
    return () => page.evaluate(() => (window as unknown as { __events: Recorded }).__events);
  }

  test('the default build loads no tracker', async ({ page }) => {
    // CI builds without VITE_UMAMI_WEBSITE_ID (only deploys of main set it), so tests and previews never count visits
    for (const path of ['/', '/datenschutz/', '/gibt-es-nicht/']) {
      await page.goto(path);
      await expect(page.locator('script[src*="umami"]')).toHaveCount(0);
    }
  });

  test('landing page sends named events, never the e-mail address', async ({ page }) => {
    await blockExternalRequests(page);
    const events = await recordEvents(page);

    await page.goto('/');
    await page.locator('#warteliste button[type="submit"]:enabled').waitFor({ state: 'attached' }); // hydrated
    await page.locator('#top a[href="#warteliste"]').first().click();
    await expect.poll(events).toContainEqual(['Warteliste Klick', { ort: 'top' }]);

    const faq = page.locator('#fragen summary').first();
    await faq.scrollIntoViewIfNeeded();
    await faq.click();
    await expect.poll(async () => (await events()).some(([name, data]) => name === 'FAQ' && !!data?.frage)).toBe(true);

    await page.locator('#wl-email').fill('name@beispiel.ch');
    await page.locator('#warteliste button[type="submit"]').click();
    await expect.poll(async () => (await events()).find(([name]) => name === 'Warteliste')?.[1]?.modus).toBe('vorschau');

    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(events).toContainEqual(['Scrolltiefe', { prozent: '100' }]);
    // A plain button (here the «next» arrow of the #ablauf row) is a generic click with its label and section
    const next = page.locator('#ablauf .fx-arrow:enabled').first();
    await next.scrollIntoViewIfNeeded();
    const label = await next.getAttribute('aria-label');
    await next.click();
    await expect.poll(events).toContainEqual(['Klick', { element: label, ort: 'ablauf' }]);
    expect(JSON.stringify(await events())).not.toContain('@');
  });

  test('time on page is reported at 10 seconds of visible time', async ({ page }) => {
    await page.clock.install();
    const events = await recordEvents(page);
    await page.goto('/');
    await page.locator('#warteliste button[type="submit"]:enabled').waitFor({ state: 'attached' }); // hydrated
    await page.clock.runFor(11_000);
    await expect.poll(events).toContainEqual(['Verweildauer', { sekunden: '10' }]);
    expect((await events()).some(([, data]) => data?.sekunden === '30')).toBe(false);
  });
});
