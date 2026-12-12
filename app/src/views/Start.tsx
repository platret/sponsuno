// Start screen of the prototype: pick a side (Mobbin: Searchable "Are you a brand or an agency?", User Interviews).
// No real sign-in yet: each card opens one fixed sample persona.
import { ArrowRight, Building2, Users } from 'lucide-react';
import wordmarkLight from '../assets/wordmark-light.svg';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';
import { Loop } from '../components/ui';
import { LegalLinks } from '../components/Legal';
import '../styles/start.css';

export function Start() {
  const { dispatch, me, firm } = useStore();
  const go = (role: 'seeker' | 'sponsor') => {
    dispatch({ type: 'role', role });
    navigate(role === 'sponsor' ? '/firma/uebersicht' : '/uebersicht', { replace: true });
  };
  return (
    <div className="start">
      <header className="start-top">
        <img src={wordmarkLight} alt="Sponsuno" width={150} height={19} />
        <span className="start-badge">Prototyp</span>
      </header>
      <main className="start-main">
        <Loop className="start-loop" />
        <h1>Willkommen bei Sponsuno.</h1>
        <p className="start-lead">Wie möchten Sie Sponsuno nutzen? Sie können die Seite später im Menü wechseln.</p>
        <div className="start-cards">
          <button type="button" className="start-card" onClick={() => go('seeker')}>
            <span className="start-card-icon" aria-hidden="true">
              <Users />
            </span>
            <span className="start-card-text">
              <span className="start-card-title">Ich suche Sponsoren</span>
              <span className="start-card-sub">Für Vereine, Sportlerinnen, Sportler und Kulturvereine</span>
              <span className="start-card-persona">Weiter als {me.name}</span>
            </span>
            <ArrowRight className="start-card-arrow" aria-hidden="true" />
          </button>
          <button type="button" className="start-card" onClick={() => go('sponsor')}>
            <span className="start-card-icon" aria-hidden="true">
              <Building2 />
            </span>
            <span className="start-card-text">
              <span className="start-card-title">Ich möchte sponsern</span>
              <span className="start-card-sub">Für Firmen aus der Region, gross und klein</span>
              <span className="start-card-persona">Weiter als {firm.name}</span>
            </span>
            <ArrowRight className="start-card-arrow" aria-hidden="true" />
          </button>
        </div>
        <p className="start-note">
          Dies ist ein Prototyp. Alle Vereine, Firmen, Personen und Zahlen sind erfunden. Es werden keine Nachrichten verschickt und keine Daten an
          Sponsuno übertragen; was Sie hier tun, bleibt in diesem Browser.
        </p>
        <LegalLinks className="start-legal" linkClassName="start-legal-link" />
      </main>
    </div>
  );
}
