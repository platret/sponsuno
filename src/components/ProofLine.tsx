import type { CSSProperties } from 'react';
import { proof } from '../content';
import '../styles/sections/proof.css';

/** Split a phrase into words for the scroll fill; the spaces stay plain text nodes, so lines break as before. */
function words(text: string, from: number) {
  return text.split(/(\s+)/).map((part, i) =>
    /^\s+$/.test(part) || part === ''
      ? part
      : <span className="proof-w" key={`${from}-${i}`} style={{ '--w': from + i / 2 } as CSSProperties}>{part}</span>,
  );
}

/** After «Erfolge, die man teilt.» (Impact; option 2, 2026-12-07, after Construct's `furnace` metrics band): one large centred statement on the
    light page that fills in word by word while it scrolls up (proof.css), then the three proof points as three quiet
    pills, each with a Bernstein dot. role="list" keeps list semantics in Safari/VoiceOver despite list-style: none. */
export function ProofLine({ copy = proof }: { copy?: typeof proof }) {
  const start = copy.statementStart.trim().split(/\s+/).length;
  return (
    <div className="proof">
      <div className="container">
        <p className="proof-statement">
          {words(copy.statementStart, 0)}
          <span className="proof-w proof-accent" style={{ '--w': start } as CSSProperties}>{copy.statementAccent}</span>
          {words(copy.statementEnd, start + 1)}
        </p>
        <ul className="proof-items" role="list" data-scroll-stagger="">
          {copy.items.map((item) => (
            <li key={item} data-reveal="" data-scroll="fade">{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
