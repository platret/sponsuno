// Error screens instead of a blank page: one boundary at the root (main.tsx, full screen in Tintenblau) and one around
// the routed views (App.tsx, inside the shell, so the navigation stays usable). Both offer to reset the Beispieldaten
// (drop the stored state, reload) and a link to the start. Also catches a view chunk that fails to load, e.g. an old
// hash after a deploy: the reload fetches the new build.
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import wordmarkLight from '../assets/wordmark-light.svg';
import { clearStoredState } from '../lib/store';
import { Loop } from './ui';
import '../styles/error.css';

interface Props {
  children: ReactNode;
  /** "root": full screen, no shell around it. "view": a page inside the shell. */
  variant: 'root' | 'view';
  /** A change (the path) clears the error, so the navigation leads out of it. */
  resetKey?: string;
}

export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('Sponsuno App:', error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <ErrorScreen variant={this.props.variant} />;
  }
}

function resetAndReload() {
  clearStoredState();
  location.reload();
}

function ErrorScreen({ variant }: { variant: Props['variant'] }) {
  const body = (
    <div className="err-body" role="alert">
      <Loop className="err-loop" />
      <h1>Etwas ist schiefgelaufen.</h1>
      <p className="err-lead">
        Diese Ansicht lässt sich gerade nicht anzeigen. Setzen Sie die Beispieldaten zurück, dann lädt die App neu. Was Sie im Prototyp
        geändert haben, geht dabei verloren.
      </p>
      <div className="btn-row err-actions">
        <button type="button" className="btn btn-primary" onClick={resetAndReload}>
          <RotateCcw aria-hidden="true" /> Beispieldaten zurücksetzen und neu laden
        </button>
        <a className={`btn ${variant === 'root' ? 'err-btn-on-dark' : 'btn-ghost'}`} href="/">
          Zum Start
        </a>
      </div>
    </div>
  );
  if (variant === 'view') return <div className="page err err-view">{body}</div>;
  return (
    <div className="err err-root">
      <header className="err-top">
        <img src={wordmarkLight} alt="Sponsuno" width={150} height={19} />
      </header>
      <main className="err-main">{body}</main>
    </div>
  );
}
