import type { CSSProperties } from 'react';
import { match, waitlistMatch, type Role } from '../content';

/**
 * Not rendered since 2026-12-09 (option 5); kept for reference (AGENTS.md → Parked, unused sources).
 * The page ended on the hero's subject (2026-12-07): the match card of the hero board, on Hafer beside the waitlist
 * form, following the chosen role (a firm for seekers, a culture club for firms). Changing the role re-keys the card,
 * so under html.motion its four criteria tick in again (hero.css keyframes are reused here by name in waitlist.css).
 * Fictional example data with one "Beispieldaten" label; decorative for screen readers (the form says it all).
 */
export function WaitlistMatch({ role }: { role: Role }) {
  const m = waitlistMatch.roles[role];
  return (
    <div className="wlm" aria-hidden="true">
      <div className="wlm-card" key={role}>
        <div className="wlm-top">
          <span className="wlm-kicker">{waitlistMatch.kicker}</span>
          <span className="wlm-label">{waitlistMatch.label}</span>
        </div>
        <div className="wlm-who">
          <span className="wlm-mark">{m.mark}</span>
          <span><strong>{m.name}</strong><small>{m.place}</small></span>
        </div>
        <ul>
          {match.criteria.map((c, i) => (
            <li key={c} style={{ '--t': i } as CSSProperties}>
              <span className="wlm-tick"><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7" /></svg></span>
              <span className="wlm-crit">{c}</span>
              <span className="wlm-val">{m.values[i]}</span>
            </li>
          ))}
        </ul>
        <p className="wlm-result">{waitlistMatch.result}</p>
      </div>
    </div>
  );
}
