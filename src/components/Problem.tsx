import { ArrowUpRight } from 'lucide-react';
import { paths, type Role } from '../content';
import '../styles/sections/problem.css';

/** The two audience routes. Keep #problem for incoming links and the mobile sticky CTA. */
export function Problem({ onChooseRole }: { onChooseRole: (role: Role) => void }) {
  return (
    <section className="section surface-paper path" id="problem" aria-labelledby="path-title">
      <div className="container">
        <div className="path-head">
          <p className="label">{paths.label}</p>
          <h2 id="path-title">{paths.title}</h2>
        </div>
        <div className="path-grid">
          {[paths.seeker, paths.sponsor].map((entry, i) => (
            <article className="path-card" key={entry.title}>
              <span className="path-index" aria-hidden="true">0{i + 1}</span>
              <p className="label path-label">{entry.label}</p>
              <h3>{entry.title}</h3>
              <p className="path-lead">{entry.text}</p>
              <ul className="path-links" role="list">
                {entry.links.map(({ label, role }) => (
                  <li key={role}><a href="#warteliste" onClick={() => onChooseRole(role)}>{label}<ArrowUpRight aria-hidden="true" /></a></li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
