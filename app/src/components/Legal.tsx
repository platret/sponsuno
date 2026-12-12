// Impressum and Datenschutz live on the website (sponsuno.ch); the app links them from the start screen, the sidebar
// foot and the phone account menu. Like the website's external links they open in a new tab, with a visually hidden
// hint (../src/lib/links.ts → NEW_TAB, ../src/content.ts → newTabHint).

export const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' } as const;
export const NEW_TAB_HINT = ' (öffnet in neuem Tab)';

export const LEGAL_LINKS = [
  { label: 'Impressum', href: 'https://sponsuno.ch/impressum/' },
  { label: 'Datenschutz', href: 'https://sponsuno.ch/datenschutz/' },
] as const;

/** The two links as a small list with its own label, for the start screen and the sidebar foot. */
export function LegalLinks({ className, linkClassName }: { className?: string; linkClassName?: string }) {
  return (
    <ul className={className} aria-label="Rechtliches">
      {LEGAL_LINKS.map((l) => (
        <li key={l.href}>
          <a className={linkClassName} href={l.href} {...NEW_TAB}>
            {l.label}
            <span className="sr-only">{NEW_TAB_HINT}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
