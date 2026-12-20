import { useEffect, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  homeFaq, seekerDecisions, seekerFaqItems, seekerImpact, seekerProof, seekerReturns, seekerScreens, seekerSteps, type Entry, type Role,
} from './content';
import { observeReveals, scrollToHash } from './lib/motion';
import { observeInteractions } from './lib/analytics';
import { MOVED_SECTIONS, pageHref, ROLE_PARAM } from './lib/links';
import { roleFromUrl, sideOf, urlFor } from './lib/side';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProofLine } from './components/ProofLine';
import { Problem } from './components/Problem';
import { Features } from './components/Features';
import { Impact } from './components/Impact';
import { Returns } from './components/Returns';
import { TeamStrip } from './components/TeamStrip';
import { HomeFaq } from './components/HomeFaq';
import { Waitlist } from './components/Waitlist';
import { Footer } from './components/Footer';
import { StickyCta } from './components/StickyCta';

/** Landing page: the opening asks which role fits (Hero.tsx), then shows the page for firms or the one for athletes and
    clubs: the same sections, each with its own words. The prerendered HTML is the page for firms. */
export default function App() {
  const [asking, setAsking] = useState(true);
  const [page, setPage] = useState<Role>('sponsor'); // the answer: decides the texts
  const [role, setRole] = useState<Role>('sponsor'); // the waitlist's role: starts with the answer, can be changed there
  const [turn, setTurn] = useState(0);
  const side = sideOf(page);

  // The address decides, before the first paint of the hydrated page and again on back and forward
  useLayoutEffect(() => {
    const root = document.documentElement;
    const read = () => {
      const wanted = roleFromUrl();
      if (wanted) { setPage(wanted); setRole(wanted); }
      // Failsafe in index.html already gave up on the question (very slow start): do not bring it back over the page
      setAsking(!wanted && !root.classList.contains('reveal-all'));
    };
    read();
    root.classList.remove('side-wait');
    // /?rolle=<role>#warteliste (static pages, e-mails) becomes the page's own address, so a shared URL carries no stale role
    const { search, hash } = window.location;
    if (new URLSearchParams(search).has(ROLE_PARAM)) window.history.replaceState(window.history.state, '', urlFor(roleFromUrl()) + hash);
    const onPop = () => { read(); setTurn((t) => t + 1); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // html.asking shows the question and nothing else (hero.css)
  useLayoutEffect(() => { document.documentElement.classList.toggle('asking', asking); }, [asking]);

  /** An answer, or null to ask again (header and menu) */
  const answer = (next: Entry | null) => {
    window.history.pushState(null, '', urlFor(next));
    flushSync(() => {
      if (next) { setPage(next); setRole(next); }
      setAsking(!next);
      setTurn((t) => t + 1);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('hero-title')?.focus({ preventScroll: true });
  };

  // Old anchors of sections that moved out (/#kosten, /#sachleistungen) go on to /#fragen (MOVED_SECTIONS). In the build an inline
  // script in the head does this before the first paint (movedScript in entry-server.tsx); this covers dev and a hash
  // typed or followed on the open page.
  useEffect(() => {
    const redirect = () => {
      const id = window.location.hash.slice(1);
      if (Object.hasOwn(MOVED_SECTIONS, id)) window.location.replace(pageHref(MOVED_SECTIONS[id]));
    };
    redirect();
    window.addEventListener('hashchange', redirect);
    return () => window.removeEventListener('hashchange', redirect);
  }, []);

  // Reveals start once the app runs; the inline failsafe in index.html is no longer needed.
  useEffect(() => {
    window.clearTimeout(window.__revealFailsafe);
    return observeReveals();
  }, [side]);

  // Statistics: clicks, opened FAQ questions, scroll depth, time on page (no-op without the Umami tracker)
  useEffect(() => observeInteractions(), []);

  // In-page links scroll below the fixed header and move focus. Handlers that already dealt with
  // a click (e.g. the mobile menu) call preventDefault and are skipped here.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.('a[href^="#"]');
      const hash = link?.getAttribute('href');
      if (!hash || hash.length < 2) return;
      e.preventDefault();
      scrollToHash(hash);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  const seeking = side === 'seeker';
  // Header and sticky bar measure the page when they mount: a new key whenever another page (or the question) shows
  const shown = asking ? 'asking' : side;
  return (
    <>
      <a className="skip-link" href="#inhalt">Zum Inhalt springen</a>
      <Header key={`header-${shown}`} side={side} onSwitch={() => answer(null)} />
      <main id="inhalt">
        <Hero side={side} turn={turn} onPick={answer} />
        <Impact copy={seeking ? seekerImpact : undefined} />
        <ProofLine copy={seeking ? seekerProof : undefined} />
        <Problem copy={seeking ? seekerDecisions : undefined} screens={seeking ? seekerScreens[page === 'athlete' ? 'athlete' : 'sportverein'] : undefined} />
        <Features key={side} steps={seeking ? seekerSteps : undefined} />
        <Returns copy={seeking ? seekerReturns : undefined} />
        <TeamStrip />
        <HomeFaq items={seeking ? seekerFaqItems : homeFaq.items} />
        <Waitlist role={role} onRoleChange={setRole} />
      </main>
      <Footer />
      <StickyCta key={`sticky-${shown}`} />
    </>
  );
}
