// Routes of the prototype. Club side at the root, firm side under /firma. "?as=seeker|sponsor" on any link signs in
// directly as that persona (handy for sharing a screen with the team).
import { lazy, Suspense, useEffect } from 'react';
import { Shell } from './components/Shell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { matchPath, navigate, usePath } from './lib/router';
import { useStore } from './lib/store';
import type { Role } from './data/types';
import { Start } from './views/Start';
import { Home } from './views/Home';

// Each screen loads when it is first opened (the overview and the start screen come with the first load)
const Find = lazy(() => import('./views/Find').then((m) => ({ default: m.Find })));
const SponsorDetail = lazy(() => import('./views/SponsorDetail').then((m) => ({ default: m.SponsorDetail })));
const Deals = lazy(() => import('./views/Deals').then((m) => ({ default: m.Deals })));
const DealDetail = lazy(() => import('./views/DealDetail').then((m) => ({ default: m.DealDetail })));
const Ki = lazy(() => import('./views/Ki').then((m) => ({ default: m.Ki })));
const Profile = lazy(() => import('./views/Profile').then((m) => ({ default: m.Profile })));
const FirmHome = lazy(() => import('./views/FirmHome').then((m) => ({ default: m.FirmHome })));
const Discover = lazy(() => import('./views/Discover').then((m) => ({ default: m.Discover })));
const SeekerDetail = lazy(() => import('./views/SeekerDetail').then((m) => ({ default: m.SeekerDetail })));
const Requests = lazy(() => import('./views/Requests').then((m) => ({ default: m.Requests })));
const FirmProfile = lazy(() => import('./views/FirmProfile').then((m) => ({ default: m.FirmProfile })));

type Route = { pattern: string; role: Role; title: string; render: (p: Record<string, string>) => React.ReactNode };

const ROUTES: Route[] = [
  { pattern: '/uebersicht', role: 'seeker', title: 'Übersicht', render: () => <Home /> },
  { pattern: '/sponsoren', role: 'seeker', title: 'Sponsoren finden', render: () => <Find /> },
  { pattern: '/sponsoren/:id', role: 'seeker', title: 'Sponsor', render: (p) => <SponsorDetail id={p.id} /> },
  { pattern: '/partnerschaften', role: 'seeker', title: 'Partnerschaften', render: () => <Deals /> },
  { pattern: '/partnerschaften/:id', role: 'seeker', title: 'Partnerschaft', render: (p) => <DealDetail id={p.id} /> },
  { pattern: '/ki-manager', role: 'seeker', title: 'KI-Manager', render: () => <Ki /> },
  { pattern: '/ki-manager/:id', role: 'seeker', title: 'KI-Manager', render: (p) => <Ki id={p.id} /> },
  { pattern: '/profil', role: 'seeker', title: 'Vereinsprofil', render: () => <Profile /> },
  { pattern: '/firma/uebersicht', role: 'sponsor', title: 'Übersicht', render: () => <FirmHome /> },
  { pattern: '/firma/entdecken', role: 'sponsor', title: 'Vereine entdecken', render: () => <Discover /> },
  { pattern: '/firma/entdecken/:id', role: 'sponsor', title: 'Profil', render: (p) => <SeekerDetail id={p.id} /> },
  { pattern: '/firma/anfragen', role: 'sponsor', title: 'Anfragen', render: () => <Requests /> },
  { pattern: '/firma/anfragen/:id', role: 'sponsor', title: 'Anfragen', render: (p) => <Requests id={p.id} /> },
  { pattern: '/firma/partnerschaften', role: 'sponsor', title: 'Partnerschaften', render: () => <Deals /> },
  { pattern: '/firma/partnerschaften/:id', role: 'sponsor', title: 'Partnerschaft', render: (p) => <DealDetail id={p.id} /> },
  { pattern: '/firma/profil', role: 'sponsor', title: 'Firmenprofil', render: () => <FirmProfile /> },
];

export function App() {
  const path = usePath();
  const { state, dispatch } = useStore();

  // ?as=seeker|sponsor signs in directly
  useEffect(() => {
    const as = new URLSearchParams(location.search).get('as');
    if (as === 'seeker' || as === 'sponsor') {
      dispatch({ type: 'role', role: as });
      const q = new URLSearchParams(location.search);
      q.delete('as');
      const s = q.toString();
      history.replaceState(null, '', location.pathname + (s ? `?${s}` : '') + location.hash);
    }
  }, [dispatch]);

  let found: { route: Route; params: Record<string, string> } | null = null;
  for (const route of ROUTES) {
    const params = matchPath(route.pattern, path);
    if (params) {
      found = { route, params };
      break;
    }
  }

  // Signed out, or on "/": the start screen. A signed-in visitor on "/" goes to their overview.
  const roleFromUrl = new URLSearchParams(location.search).get('as');
  const role = state.role ?? (roleFromUrl === 'seeker' || roleFromUrl === 'sponsor' ? roleFromUrl : null);

  useEffect(() => {
    if (!role) {
      document.title = 'Sponsuno App';
      return;
    }
    if (!found) {
      navigate(role === 'sponsor' ? '/firma/uebersicht' : '/uebersicht', { replace: true });
      return;
    }
    if (found.route.role !== role) {
      // A link to the other side switches the perspective (the prototype has one club and one firm)
      dispatch({ type: 'role', role: found.route.role });
    }
    document.title = `${found.route.title} · Sponsuno`;
  }, [role, found, dispatch]);

  if (!role) return <Start />;
  if (!found) return null;
  return (
    <Shell key={found.route.role}>
      <ErrorBoundary variant="view" resetKey={path}>
        <Suspense fallback={<div className="page" aria-busy="true" />}>{found.route.render(found.params)}</Suspense>
      </ErrorBoundary>
    </Shell>
  );
}
