import { useEffect, useState } from 'react';
import { waitlist, type Role } from './content';
import { observeReveals, scrollToHash } from './lib/motion';
import { observeInteractions } from './lib/analytics';
import { MOVED_SECTIONS, pageHref, ROLE_PARAM } from './lib/links';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProofLine } from './components/ProofLine';
import { Problem } from './components/Problem';
import { Features } from './components/Features';
import { Audience } from './components/Audience';
import { TeamStrip } from './components/TeamStrip';
import { HomeFaq } from './components/HomeFaq';
import { Waitlist } from './components/Waitlist';
import { Footer } from './components/Footer';
import { StickyCta } from './components/StickyCta';

/**
 * The landing page (D1 redesign, 2026-11-24): hero («Punkte» field), proof line, «Heute» (problem), «Mit Sponsuno»
 * (features), how it works, audience («Für wen», two cards), team row and short FAQ (2026-11-25), waitlist.
 * KI-Manager, Kosten, the full FAQ and the team page are static pages (InfoPage.tsx).
 */
export default function App() {
  const [role, setRole] = useState<Role>('athlete');

  // Old links to a section that now has its own page (/#kosten, /#fragen …) go to that page. In the build an inline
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

  // Entry points elsewhere (guides, demo) link to /?rolle=<role>#warteliste to preselect the waitlist role
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get(ROLE_PARAM);
    const preset = waitlist.roles.find((r) => r.value === wanted);
    if (preset) setRole(preset.value);
    // Drop the parameter so in-page links and a shared URL do not carry a stale role
    if (wanted === null) return;
    params.delete(ROLE_PARAM);
    const rest = params.toString();
    const { pathname, hash } = window.location;
    window.history.replaceState(window.history.state, '', `${pathname}${rest ? `?${rest}` : ''}${hash}`);
  }, []);

  // Reveals start once the app runs; the inline failsafe in index.html is no longer needed.
  useEffect(() => {
    window.clearTimeout(window.__revealFailsafe);
    return observeReveals();
  }, []);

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

  return (
    <>
      <a className="skip-link" href="#inhalt">Zum Inhalt springen</a>
      <Header />
      <main id="inhalt">
        <Hero onChooseRole={setRole} />
        <ProofLine />
        <Problem />
        <Features />
        <Audience onChooseRole={setRole} />
        <TeamStrip />
        <HomeFaq />
        <Waitlist role={role} onRoleChange={setRole} />
      </main>
      <Footer />
      <StickyCta />
    </>
  );
}
