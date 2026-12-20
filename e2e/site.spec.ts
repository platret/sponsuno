import { expect, test, type Page } from '@playwright/test';

// Browser smoke tests of the built site (`npm run build`, then `npm run test:e2e`). Few and stable on purpose: no
// screenshots, no animation timing, no copy (content.ts changes often); structure, ids and behaviour only.

// '/' opens with the role question (Hero.tsx); these addresses skip it (src/lib/side.ts)
const SPONSOR = '/?fuer=firma';
const SEEKER = '/?fuer=verein';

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

for (const path of ['/', SPONSOR, SEEKER]) {
  test(`${path} loads without console errors and shows its H1`, async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toBeVisible();
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });
}

test.describe('the role question on the first visit', () => {
  for (const [i, value, role] of [[0, 'firma', 'sponsor'], [1, 'sport', 'athlete'], [2, 'verein', 'sportverein']] as const) {
    test(`answer ${role} opens its page by keyboard; the header switch and Back ask again`, async ({ page }) => {
      await page.goto('/');
      const gate = page.locator('.hero-gate');
      await expect(page.locator('#warteliste button[type="submit"]')).toBeEnabled(); // hydrated
      await expect(gate).toBeVisible();
      for (const rest of ['.site-header', '#fuer-wen', '#warteliste', '.ft']) await expect(page.locator(rest)).toBeHidden();
      await expect(page.locator('.hero-how li')).toHaveCount(3); // the short explanation under the question
      await expect(page.locator('.hero-how')).toBeVisible();
      await gate.locator('button').nth(i).focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(`/?fuer=${value}`);
      await expect(gate).toBeHidden();
      await expect(page.locator('.hero-how')).toBeHidden();
      await expect(page.locator('h1')).toBeFocused();
      await expect(page.locator('.site-header')).toBeVisible();
      await expect(page.locator(`#warteliste input[value="${role}"]`)).toBeChecked();
      await page.reload();
      await expect(gate).toBeHidden();
      await expect(page.locator(`#warteliste input[value="${role}"]`)).toBeChecked();
      await page.locator('.header-switch').click();
      await expect(gate).toBeVisible();
      await expect(page).toHaveURL('/');
      await page.goBack();
      await expect(gate).toBeHidden();
      await page.goBack();
      await expect(gate).toBeVisible();
      expect(await page.evaluate(() => localStorage.length + sessionStorage.length + document.cookie.length)).toBe(0);
    });
  }

  test('a link to a section or a role skips it', async ({ page }) => {
    for (const [path, role] of [['/#warteliste', 'sponsor'], ['/?rolle=athlete#warteliste', 'athlete'], ['/?rolle=kulturverein#warteliste', 'kulturverein']]) {
      await page.goto(path);
      await expect(page.locator('#warteliste button[type="submit"]')).toBeEnabled(); // hydrated
      await expect(page.locator('.hero-gate')).toBeHidden();
      await expect(page.locator(`#warteliste input[value="${role}"]`)).toBeChecked();
    }
  });

  test('without JavaScript the sponsor page shows', async ({ browser }) => {
    const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
    await page.goto('/');
    await expect(page.locator('.hero-gate')).toBeHidden();
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('#fuer-wen')).toBeVisible();
    await page.close();
  });
});

test('the steps of #ablauf open one at a time', async ({ page }) => {
  await page.goto(SPONSOR);
  const steps = page.locator('#ablauf button');
  await expect(steps).toHaveCount(4);
  await steps.nth(2).click();
  await expect(steps.nth(2)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#ablauf p:visible')).toHaveCount(1);
});

test('a click on a step or a question counts while its block is still coming into view', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  for (const [block, row] of [['.fx-layout', '#ablauf button >> nth=1'], ['.hf-list', '.hf-list summary >> nth=0']]) {
    await page.goto(SPONSOR);
    await page.evaluate((q) => window.scrollTo({ top: document.querySelector(q)!.getBoundingClientRect().top + scrollY - 740, behavior: 'instant' }), block);
    await page.waitForTimeout(200);
    const box = (await page.locator(row).boundingBox())!;
    expect(box.y + box.height).toBeLessThan(1000);
    await page.mouse.click(box.x + 40, box.y + box.height - 5);
    if (block === '.hf-list') await expect(page.locator('.hf-list details').first()).toHaveAttribute('open', '');
    else await expect(page.locator(row)).toHaveAttribute('aria-expanded', 'true');
  }
});

for (const width of [1440, 1000]) test(`${width} px: over the waitlist the header ends on the role switch, without a gap`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(SPONSOR);
  await page.locator('#warteliste').evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + 60, behavior: 'instant' }));
  await expect(page.locator('.header-cta')).toBeHidden();
  await expect(page.locator('.header-switch')).toBeVisible();
  await expect.poll(() => page.evaluate(() => {
    const right = (q: string) => document.querySelector(q)!.getBoundingClientRect().right;
    return right('.header-inner') - right('.header-switch');
  })).toBeLessThan(10);
});

test('price page: the best five hits show only with the plan, without JavaScript', async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' })).newPage();
  await page.goto('/preise/');
  const hits = page.locator('.pr-hit');
  await expect(hits.nth(0)).toBeHidden();
  await expect(hits.nth(5)).toBeVisible();
  await page.locator('.pr-switch input[value="mit"]').check();
  await expect(hits.nth(0)).toBeVisible();
  await page.close();
});

for (const path of [SPONSOR, SEEKER]) test(`${path}: the header pill turns dark exactly while a dark panel lies behind its middle, and paints no strip`, async ({ page }) => {
  await page.goto(path);
  const header = page.locator('.site-header');
  await expect(header).toHaveClass(/is-light/);
  const { mid, edges } = await page.evaluate(() => {
    const bar = document.querySelector('.header-inner')!.getBoundingClientRect();
    return {
      mid: bar.top + bar.height / 2,
      edges: [...document.querySelectorAll('[data-header-dark]')].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY };
      }),
    };
  });
  const max = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
  // 12 px before and after each edge reaches the middle of the pill
  const stops = edges.flatMap(({ top, bottom }) => [
    [top - mid - 12, /is-light/], [top - mid + 12, /is-dark/], [bottom - mid - 12, /is-dark/], [bottom - mid + 12, /is-light/],
  ] as [number, RegExp][]).filter(([y]) => y >= 0 && y <= max);
  expect(stops.length).toBeGreaterThanOrEqual(2);
  for (const [y, tone] of stops) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: 'instant' }), y);
    await expect(header, `at ${Math.round(y)} px`).toHaveClass(tone);
    await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
});

test('every header nav link leads to a landing page section', async ({ page }) => {
  // Since 2026-11-25 the nav holds only landing page anchors (content.ts → nav): each target exists once, and a click
  // keeps the page, sets the hash and brings the section into view.
  await page.goto(SPONSOR);
  const links = page.locator('.site-header nav a[href^="#"]'); // «Preise» is a page of its own, check-dist checks its link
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

test('pages download only their preloaded font files (the core subsets)', async ({ page }) => {
  // src/styles/fonts.css: each face has a core file (preloaded) and an extra file for characters the site's own text
  // does not use; scripts/check-dist.mjs checks the text, this checks what the browser actually fetches.
  for (const path of ['/', SPONSOR, SEEKER, '/preise/', '/datenschutz/', '/impressum/']) {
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

test('the waitlist defaults to sponsors but visitors can switch roles', async ({ page }) => {
  await page.goto(SPONSOR);
  const form = page.locator('#warteliste');
  const sponsor = form.locator('input[value="sponsor"]');
  const culture = form.locator('input[value="kulturverein"]');
  await expect(sponsor).toBeChecked();
  // Scroll first: the form card's scroll-driven rise settles one frame after a scroll, and check() would click at the
  // position of that frame (its stability wait runs before its own scroll)
  await culture.scrollIntoViewIfNeeded();
  await culture.check();
  await expect(culture).toBeChecked();
});

test('the impact photos render in AVIF and link to their credits', async ({ page }) => {
  await page.goto(SPONSOR);
  const images = page.locator('#fuer-wen img');
  await expect(images).toHaveCount(3);
  for (const img of await images.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth > 0 && el.currentSrc.endsWith('.avif'))).toBe(true);
  }
  await page.locator('footer a[href$="impressum/#urheberrecht"]').click();
  await expect(page.locator('#urheberrecht')).toBeVisible();
  await expect(page.getByText('Alin Serban', { exact: false })).toBeVisible();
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

  for (const path of ['/', SPONSOR, SEEKER, '/preise/', '/datenschutz/', '/impressum/']) {
    test(`${path} has no horizontal overflow`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      expect(await horizontalOverflow(page), 'overflow at the top').toBeLessThanOrEqual(0);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      expect(await horizontalOverflow(page), 'overflow at the bottom').toBeLessThanOrEqual(0);
    });
  }

  test('the header controls fit inside the bar, and only one waitlist button shows at a time', async ({ page }) => {
    await page.goto(SPONSOR);
    await expect(page.locator('h1')).toBeVisible();
    const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
    const bar = await box('.site-header .header-inner');
    for (const sel of ['.site-header .header-cta', '.site-header .menu-toggle']) {
      const b = await box(sel);
      expect(b.y, sel).toBeGreaterThanOrEqual(bar.y);
      expect(b.y + b.height, sel).toBeLessThanOrEqual(bar.y + bar.height);
    }
    const headerCta = page.locator('.site-header .header-cta');
    const stickyCta = page.locator('.sticky-cta .btn');
    // Past the hero the sticky bar takes over from the header's button
    await page.locator('#fuer-wen').evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().bottom + window.scrollY - 400));
    await expect(stickyCta).toBeVisible();
    await expect(headerCta).toBeHidden();
    // At the waitlist its own button is the only one
    await page.locator('#warteliste').scrollIntoViewIfNeeded();
    await expect(stickyCta).toBeHidden();
    await expect(headerCta).toBeHidden();
  });
});

test.describe('prefers-reduced-motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('homepage shows its content without motion', async ({ page }) => {
    await page.goto(SPONSOR);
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

    await page.goto(SPONSOR);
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
    // A plain button (here the pause toggle of the waitlist ground) is a generic click with its label and section
    const pause = page.locator('#warteliste .wl-pause');
    await pause.scrollIntoViewIfNeeded();
    const label = await pause.getAttribute('aria-label');
    await pause.click();
    await expect.poll(events).toContainEqual(['Klick', { element: label, ort: 'warteliste' }]);
    expect(JSON.stringify(await events())).not.toContain('@');
  });

  test('time on page is reported at 10 seconds of visible time', async ({ page }) => {
    await page.clock.install();
    const events = await recordEvents(page);
    await page.goto(SPONSOR);
    await page.locator('#warteliste button[type="submit"]:enabled').waitFor({ state: 'attached' }); // hydrated
    await page.clock.runFor(11_000);
    await expect.poll(events).toContainEqual(['Verweildauer', { sekunden: '10' }]);
    expect((await events()).some(([, data]) => data?.sekunden === '30')).toBe(false);
  });
});
