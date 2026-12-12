import { CalendarDays, Globe, Mic, Newspaper, Shirt, Ticket, type LucideIcon } from 'lucide-react';
import { returns } from '../content';
import '../styles/sections/returns.css';

type IconKey = (typeof returns.items)[number]['icon'];

// One Lucide icon per kind of Gegenleistung, as a scan aid; decorative (aria-hidden), the title says it in words
const ICONS: Record<IconKey, LucideIcon> = {
  visibility: Shirt,
  print: Newspaper,
  events: CalendarDays,
  appearance: Mic,
  online: Globe,
  access: Ticket,
};

/**
 * «Was Ihre Firma zurückbekommt» (#gegenleistungen, since 2026-12-12): the sponsor's first question, answered right
 * after «Mit Sponsuno» (whose third step is «Ziele und Gegenleistungen klären»). Head, then «Zum Beispiel:» and six
 * examples under hairlines (three, two or one per row), each with a small icon tile, then the note that Gegenleistungen
 * are agreed before the start. Copy: content.ts → returns (shared with the parked /fuer-firmen/).
 * Static, no JS; works the same without it.
 */
export function Returns() {
  return (
    <section className="section rt" id="gegenleistungen" aria-labelledby="rt-title">
      <div className="container">
        <div className="rt-head" data-reveal="" data-scroll="rise">
          <p className="kick">{returns.label}</p>
          <h2 id="rt-title">{returns.title}</h2>
          <p className="section-intro">{returns.intro}</p>
        </div>
        <p className="rt-lead" data-reveal="" data-scroll="fade">{returns.examplesLead}</p>
        <ul className="rt-list" role="list" data-scroll-stagger="">
          {returns.items.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <li className="rt-item" key={item.title} data-reveal="" data-scroll="rise">
                <span className="rt-icon" aria-hidden="true"><Icon size={22} strokeWidth={1.6} aria-hidden="true" focusable="false" /></span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            );
          })}
        </ul>
        <p className="rt-after" data-reveal="" data-scroll="rise">{returns.after}</p>
      </div>
    </section>
  );
}
