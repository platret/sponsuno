/**
 * Cookieless visitor statistics with Umami Cloud (free «Hobby» plan: 1 website, 100k events a month, 6 months of
 * data; no cookies, no consent banner needed; see the Datenschutz section «Besuchsstatistik mit Umami»). The tracker
 * itself is a <script> in the head of every page, written by headFor() in entry-server.tsx, and only when the build has
 * VITE_UMAMI_WEBSITE_ID (CI sets it for deploys of main only, so PR previews, local builds and the e2e tests send
 * nothing; data-domains limits it to sponsuno.ch on top). Umami counts page views, referrers, countries and devices on
 * its own; the landing page adds the named events below. Mind the free plan's budget: every event counts.
 *
 * Never put personal data into an event: no e-mail address, no free text a visitor typed.
 */

/** Named events. In Umami they show under Events; Goals and Funnels can be built from them. */
export type AnalyticsEvent =
  | 'Warteliste'          // waitlist form submitted successfully; data: rolle, modus (live | vorschau)
  | 'Warteliste Fehler'   // the waitlist request failed (network or server error); data: rolle
  | 'Warteliste Klick'    // a link to #warteliste was clicked; data: ort (header, menu, sticky, top, ablauf …)
  | 'FAQ'                 // a FAQ question was opened; data: frage
  | 'E-Mail Klick'        // a mailto: link was clicked; data: ort
  | 'Externer Link'       // a link to another website was clicked; data: ziel (host name), ort
  | 'Klick'               // any other button or link; data: element (its label, max. 60 characters), ort
  | 'Scrolltiefe'         // the landing page was scrolled to 25, 50, 75 or 100 % (once each per visit); data: prozent
  | 'Verweildauer';       // the landing page was open and visible for 10, 30, 60, 120 or 300 s; data: sekunden

type Data = Record<string, string>;

declare global {
  interface Window {
    umami?: { track: (event: string, data?: Data) => void };
  }
}

/** Sends an event if the tracker is on the page; a no-op otherwise (dev, previews, blocked script). */
export function track(event: AnalyticsEvent, data?: Data): void {
  try {
    window.umami?.track(event, data);
  } catch {
    // Statistics must never break the page
  }
}

/** Where on the page a click happened: the header, the mobile menu, the sticky bar, the footer, or the id of the section. */
function placeOf(el: Element): string {
  if (el.closest('.site-header')) return 'header';
  if (el.closest('#menu')) return 'menu';
  if (el.closest('.sticky-cta')) return 'sticky';
  if (el.closest('footer')) return 'footer';
  return el.closest('section[id]')?.id ?? 'andere';
}

const SCROLL_MARKS = [25, 50, 75, 100];
/** Seconds of visible time on the landing page. Umami cannot time a visit with a single page view by itself (no second
 * request to measure against), and this site is mostly one page, so these events carry the time spent. */
const TIME_MARKS = [10, 30, 60, 120, 300];

/** What a button or link says: its aria-label or its text, collapsed and cut to 60 characters. */
function labelOf(el: Element): string {
  const text = (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
  return text.slice(0, 60) || el.tagName.toLowerCase();
}

/**
 * Landing page events: clicks on links and buttons, opened FAQ questions, time on page, delegated from the document (capture phase, so handlers
 * that call preventDefault, like the in-page scrolling in App.tsx or the mobile menu, do not hide the click), and the
 * scroll depth. Returns the cleanup.
 */
export function observeInteractions(): () => void {
  const onClick = (e: MouseEvent) => {
    const target = (e.target as Element | null)?.closest?.('a[href], button, summary');
    // FAQ rows (summary) are counted by their toggle; the submit button by the waitlist events of Waitlist.tsx
    if (!target || target.matches('summary, button[type="submit"]')) return;
    const ort = placeOf(target);
    if (target instanceof HTMLAnchorElement) {
      const href = target.getAttribute('href') ?? '';
      if (href.endsWith('#warteliste')) return track('Warteliste Klick', { ort });
      if (href.startsWith('mailto:')) return track('E-Mail Klick', { ort });
      if (/^https?:$/.test(target.protocol) && target.hostname !== location.hostname) {
        return track('Externer Link', { ziel: target.hostname, ort });
      }
    }
    track('Klick', { element: labelOf(target), ort });
  };

  // <details> fires "toggle" on itself only (it does not bubble), so listen in the capture phase
  const onToggle = (e: Event) => {
    const details = e.target;
    if (!(details instanceof HTMLDetailsElement) || !details.open) return;
    const question = details.querySelector('summary')?.textContent?.trim();
    if (question) track('FAQ', { frage: question });
  };

  // Scroll depth: the bottom of the viewport against the page height, each mark once; checked at most once a frame
  const reached = new Set<number>();
  let frame = 0;
  const measure = () => {
    frame = 0;
    const root = document.documentElement;
    const depth = ((window.scrollY + window.innerHeight) / root.scrollHeight) * 100;
    for (const mark of SCROLL_MARKS) {
      // 100 % with a little slack: the last pixel row is not always reachable (rounding, a sticky bar)
      if (!reached.has(mark) && depth >= (mark === 100 ? 98 : mark)) {
        reached.add(mark);
        track('Scrolltiefe', { prozent: String(mark) });
      }
    }
    if (reached.size === SCROLL_MARKS.length) window.removeEventListener('scroll', onScroll);
  };
  const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };

  // Time on page: counts only while the tab is visible, one tick a second, each mark once
  let seconds = 0;
  let timeMark = 0;
  const timer = window.setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    seconds += 1;
    if (seconds >= TIME_MARKS[timeMark]) {
      track('Verweildauer', { sekunden: String(TIME_MARKS[timeMark]) });
      timeMark += 1;
      if (timeMark === TIME_MARKS.length) window.clearInterval(timer);
    }
  }, 1000);

  document.addEventListener('click', onClick, true);
  document.addEventListener('toggle', onToggle, true);
  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('toggle', onToggle, true);
    window.removeEventListener('scroll', onScroll);
    cancelAnimationFrame(frame);
    window.clearInterval(timer);
  };
}
