// App frame: Tintenblau sidebar (desktop), top bar with search and notifications, bottom tab bar (phones).
// Pattern references (Mobbin): Attio / Twenty sidebar with an account switcher on top, Fiverr's five-tab bar.
import { useState, type ReactNode } from 'react';
import {
  ArrowLeftRight,
  Bell,
  BellOff,
  CheckCheck,
  Building2,
  ChevronsUpDown,
  Compass,
  ExternalLink,
  Handshake,
  Inbox,
  LayoutGrid,
  LogOut,
  RotateCcw,
  Search,
  Trash2,
  UserRound,
} from 'lucide-react';
import wordmarkLight from '../assets/wordmark-light.svg';
import wordmarkDark from '../assets/wordmark-dark.svg';
import { navigate, usePath } from '../lib/router';
import { useStore } from '../lib/store';
import { relPast } from '../lib/format';
import { Avatar, Link, Loop, useMenu, useToast } from './ui';
import { LEGAL_LINKS, LegalLinks, NEW_TAB, NEW_TAB_HINT } from './Legal';

interface NavItem {
  to: string;
  label: string;
  short: string;
  icon: ReactNode;
  badge?: number;
}

function useNav(): NavItem[] {
  const { state } = useStore();
  if (state.role === 'sponsor') {
    const newRequests = state.partnerships.filter((p) => p.sponsorId === state.sponsorId && p.stage === 'angefragt').length;
    return [
      { to: '/firma/uebersicht', label: 'Übersicht', short: 'Übersicht', icon: <LayoutGrid /> },
      { to: '/firma/entdecken', label: 'Vereine entdecken', short: 'Entdecken', icon: <Compass /> },
      { to: '/firma/anfragen', label: 'Anfragen', short: 'Anfragen', icon: <Inbox />, badge: newRequests },
      { to: '/firma/partnerschaften', label: 'Partnerschaften', short: 'Partner', icon: <Handshake /> },
      { to: '/firma/profil', label: 'Firmenprofil', short: 'Profil', icon: <Building2 /> },
    ];
  }
  const newDrafts = state.drafts.filter((d) => d.status === 'neu' || d.status === 'bearbeitet').length;
  return [
    { to: '/uebersicht', label: 'Übersicht', short: 'Übersicht', icon: <LayoutGrid /> },
    { to: '/sponsoren', label: 'Sponsoren finden', short: 'Finden', icon: <Compass /> },
    { to: '/partnerschaften', label: 'Partnerschaften', short: 'Partner', icon: <Handshake /> },
    { to: '/ki-manager', label: 'KI-Manager', short: 'KI', icon: <Loop className="nav-loop" />, badge: newDrafts },
    { to: '/profil', label: 'Vereinsprofil', short: 'Profil', icon: <UserRound /> },
  ];
}

function isActive(path: string, to: string) {
  return path === to || path.startsWith(`${to}/`);
}

function AccountSwitcher() {
  const { state, dispatch, me, firm } = useStore();
  const { open, setOpen, ref } = useMenu();
  const isFirm = state.role === 'sponsor';
  const who = isFirm ? firm : me;
  return (
    <div className="sb-account" ref={ref}>
      <button type="button" className="sb-account-btn" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}>
        <Avatar initials={who.initials} tint={isFirm ? 'amber' : 'amber'} size="sm" />
        <span className="sb-account-text">
          <span className="sb-account-name">{who.name}</span>
          <span className="sb-account-role">{isFirm ? 'Firma' : 'Verein'} · {isFirm ? firm.contact.name : me.contact.name}</span>
        </span>
        <ChevronsUpDown className="sb-account-chev" />
      </button>
      {open && (
        <div className="menu sb-account-menu" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              dispatch({ type: 'role', role: isFirm ? 'seeker' : 'sponsor' });
              navigate(isFirm ? '/uebersicht' : '/firma/uebersicht');
            }}
          >
            <ArrowLeftRight /> {isFirm ? `Als ${me.name} ansehen` : `Als ${firm.name} ansehen`}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              dispatch({ type: 'role', role: null });
              navigate('/');
            }}
          >
            <LogOut /> Abmelden
          </button>
        </div>
      )}
    </div>
  );
}

function Sidebar() {
  const path = usePath();
  const nav = useNav();
  const { state, dispatch } = useStore();
  const toast = useToast();
  const home = state.role === 'sponsor' ? '/firma/uebersicht' : '/uebersicht';
  return (
    <aside className="sb" aria-label="Hauptnavigation">
      <Link to={home} className="sb-logo" aria-label="Sponsuno, zur Übersicht">
        <img src={wordmarkLight} alt="" width={132} height={17} />
      </Link>
      <AccountSwitcher />
      <nav className="sb-nav">
        {nav.map((n) => (
          <Link key={n.to} to={n.to} className="sb-link" aria-current={isActive(path, n.to) ? 'page' : undefined}>
            {n.icon}
            <span>{n.label}</span>
            {!!n.badge && <span className="sb-badge" aria-label={`${n.badge} neu`}>{n.badge}</span>}
          </Link>
        ))}
      </nav>
      <div className="sb-foot">
        <div className="sb-proto">
          <span className="label">Prototyp</span>
          <p>Alle Vereine, Firmen und Zahlen sind Beispieldaten. Nichts wird wirklich gesendet.</p>
          <button
            type="button"
            className="sb-foot-link"
            onClick={() => {
              dispatch({ type: 'reset' });
              toast('Beispieldaten zurückgesetzt');
            }}
          >
            <RotateCcw /> Beispieldaten zurücksetzen
          </button>
          <a className="sb-foot-link" href="https://sponsuno.ch" {...NEW_TAB}>
            <ExternalLink aria-hidden="true" /> sponsuno.ch<span className="sr-only">{NEW_TAB_HINT}</span>
          </a>
        </div>
        <LegalLinks className="sb-legal" linkClassName="sb-legal-link" />
      </div>
    </aside>
  );
}

function Notifications() {
  const { state, dispatch } = useStore();
  const { open, setOpen, ref } = useMenu();
  const toast = useToast();
  const role = state.role ?? 'seeker';
  const list = state.notifications.filter((n) => n.role === role).sort((a, b) => b.at.localeCompare(a.at));
  const unread = list.filter((n) => !n.read).length;
  return (
    <div className="tb-notes" ref={ref}>
      <button
        type="button"
        className="btn btn-quiet btn-icon tb-bell"
        data-unread={unread > 0 || undefined}
        aria-label={unread ? `Mitteilungen, ${unread} neu` : 'Mitteilungen'}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen(!open)}
      >
        <Bell />
        {unread > 0 && (
          <span className="tb-count" key={unread} aria-hidden="true">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <div className="menu tb-notes-menu" role="menu" aria-label="Mitteilungen">
          <div className="tb-notes-head">
            <span className="tb-notes-title">
              Mitteilungen{unread > 0 && <span className="tb-notes-new">{unread} neu</span>}
            </span>
            {list.length > 0 && (
              <span className="tb-notes-actions">
                <button type="button" className="tb-notes-act" disabled={!unread} onClick={() => dispatch({ type: 'readNotifications', role })}>
                  <CheckCheck /> Alle gelesen
                </button>
                <button
                  type="button"
                  className="tb-notes-act"
                  onClick={() => {
                    dispatch({ type: 'clearNotifications', role });
                    toast('Mitteilungen geleert');
                  }}
                >
                  <Trash2 /> Leeren
                </button>
              </span>
            )}
          </div>
          {list.length === 0 && (
            <div className="tb-notes-empty">
              <BellOff aria-hidden="true" />
              <p>Keine Mitteilungen. Hier erscheint, was neu ist.</p>
            </div>
          )}
          <div className="tb-notes-list">
            {list.map((n) => (
              <Link
                key={n.id}
                to={n.to}
                role="menuitem"
                className="tb-note"
                data-unread={!n.read || undefined}
                onClick={() => {
                  dispatch({ type: 'readNotification', id: n.id });
                  setOpen(false);
                }}
              >
                <span className="tb-note-dot" aria-hidden="true" />
                <span className="tb-note-body">
                  <span className="tb-note-text">
                    {!n.read && <span className="sr-only">Neu: </span>}
                    {n.text}
                  </span>
                  <span className="tb-note-time">{relPast(n.at)}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Phones: the account menu lives in the top bar (the sidebar is hidden there). */
function MobileAccount() {
  const { state, dispatch, me, firm } = useStore();
  const { open, setOpen, ref } = useMenu();
  const toast = useToast();
  const isFirm = state.role === 'sponsor';
  const who = isFirm ? firm : me;
  return (
    <div className="tb-account" ref={ref}>
      <button type="button" className="tb-account-btn" aria-label={`Konto: ${who.name}`} aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen(!open)}>
        <Avatar initials={who.initials} tint="amber" size="sm" />
      </button>
      {open && (
        <div className="menu tb-account-menu" role="menu">
          <div className="tb-account-who">
            <span className="strong">{who.name}</span>
            <span className="muted xs">
              {isFirm ? 'Firma' : 'Verein'} · {who.contact.name}
            </span>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              dispatch({ type: 'role', role: isFirm ? 'seeker' : 'sponsor' });
              navigate(isFirm ? '/uebersicht' : '/firma/uebersicht');
            }}
          >
            <ArrowLeftRight /> {isFirm ? `Als ${me.name} ansehen` : `Als ${firm.name} ansehen`}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              dispatch({ type: 'reset' });
              toast('Beispieldaten zurückgesetzt');
            }}
          >
            <RotateCcw /> Beispieldaten zurücksetzen
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              dispatch({ type: 'role', role: null });
              navigate('/');
            }}
          >
            <LogOut /> Abmelden
          </button>
          <div className="tb-account-legal" role="group" aria-label="Rechtliches">
            {LEGAL_LINKS.map((l) => (
              <a key={l.href} role="menuitem" href={l.href} {...NEW_TAB} onClick={() => setOpen(false)}>
                {l.label}
                <span className="sr-only">{NEW_TAB_HINT}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TopBar() {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const target = state.role === 'sponsor' ? '/firma/entdecken' : '/sponsoren';
  const home = state.role === 'sponsor' ? '/firma/uebersicht' : '/uebersicht';
  const path = usePath();
  const onSearchPage = path === target;
  return (
    <header className="tb">
      <Link to={home} className="tb-logo" aria-label="Sponsuno, zur Übersicht">
        <img src={wordmarkDark} alt="" width={112} height={14} />
      </Link>
      <form
        className="tb-search"
        data-hidden-mobile={onSearchPage || undefined}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          navigate(`${target}${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`);
          setQ('');
        }}
      >
        <Search aria-hidden="true" />
        <input
          className="tb-search-input"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={state.role === 'sponsor' ? 'Vereine, Sportarten, Orte suchen' : 'Firmen, Branchen, Orte suchen'}
          aria-label="Suchen"
        />
      </form>
      <div className="tb-end">
        <span className="tb-proto tag tag-soft">Beispieldaten</span>
        <Notifications />
        <MobileAccount />
      </div>
    </header>
  );
}

function TabBar() {
  const path = usePath();
  const nav = useNav();
  return (
    <nav className="tabbar" aria-label="Hauptnavigation">
      {nav.map((n) => (
        <Link key={n.to} to={n.to} className="tabbar-link" aria-current={isActive(path, n.to) ? 'page' : undefined}>
          <span className="tabbar-icon">
            {n.icon}
            {!!n.badge && <span className="tabbar-badge">{n.badge}</span>}
          </span>
          <span>{n.short}</span>
        </Link>
      ))}
    </nav>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <a className="skip" href="#main">
        Zum Inhalt springen
      </a>
      <Sidebar />
      <div className="shell-main">
        <TopBar />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <TabBar />
    </div>
  );
}
