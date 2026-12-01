// Transparent matching on four criteria (region, kind of support, interests, budget). Every result explains
// itself in plain sentences, so nobody has to trust a black-box score.
import type { Criterion, CriterionState, Match, Region, Seeker, Sponsor } from '../data/types';

const NEIGHBOURS: Record<Region, Region[]> = {
  Winterthur: ['Zürich', 'Zürcher Oberland', 'Zürcher Unterland', 'Weinland', 'Thurgau'],
  Zürich: ['Winterthur', 'Zürcher Oberland', 'Zürcher Unterland'],
  'Zürcher Oberland': ['Winterthur', 'Zürich', 'St. Gallen'],
  'Zürcher Unterland': ['Winterthur', 'Zürich', 'Schaffhausen'],
  Weinland: ['Winterthur', 'Thurgau', 'Schaffhausen'],
  Thurgau: ['Winterthur', 'Weinland', 'St. Gallen'],
  Schaffhausen: ['Weinland', 'Zürcher Unterland'],
  'St. Gallen': ['Thurgau', 'Zürcher Oberland'],
};

export function isNear(a: Region, b: Region): boolean {
  return a === b || NEIGHBOURS[a].includes(b);
}

const value = (s: CriterionState) => (s === 'match' ? 1 : s === 'partial' ? 0.5 : 0);

export function matchOf(seeker: Seeker, sponsor: Sponsor): Match {
  const criteria: Criterion[] = [];

  // Region
  if (seeker.region === sponsor.region) {
    criteria.push({ key: 'region', label: 'Region', state: 'match', detail: `Beide in der Region ${sponsor.region}.` });
  } else if (isNear(seeker.region, sponsor.region)) {
    criteria.push({ key: 'region', label: 'Region', state: 'partial', detail: `${sponsor.region} ist Nachbarregion von ${seeker.region}.` });
  } else {
    criteria.push({ key: 'region', label: 'Region', state: 'miss', detail: `${sponsor.region} ist weiter weg.` });
  }

  // Support kind
  const overlap = seeker.needs.filter((k) => sponsor.offers.includes(k));
  if (overlap.length === 0) {
    criteria.push({ key: 'support', label: 'Art der Hilfe', state: 'miss', detail: `Bietet ${sponsor.offers.join(' und ')}, gesucht ist ${seeker.needs.join(', ')}.` });
  } else if (overlap.length >= Math.min(2, seeker.needs.length)) {
    criteria.push({ key: 'support', label: 'Art der Hilfe', state: 'match', detail: `Bietet ${overlap.join(' und ')}.` });
  } else {
    criteria.push({ key: 'support', label: 'Art der Hilfe', state: 'partial', detail: `Bietet ${overlap.join(', ')}, nicht aber ${seeker.needs.filter((k) => !overlap.includes(k)).join(', ')}.` });
  }

  // Interests: discipline first, then broader themes
  const themeHits = seeker.themes.filter((t) => sponsor.interests.includes(t));
  if (sponsor.interests.includes(seeker.discipline)) {
    criteria.push({ key: 'interest', label: 'Interessen', state: 'match', detail: `Fördert ${seeker.discipline}${themeHits.length ? ` und ${themeHits[0]}` : ''}.` });
  } else if (themeHits.length) {
    criteria.push({ key: 'interest', label: 'Interessen', state: 'partial', detail: `Fördert ${themeHits.join(' und ')}, nicht speziell ${seeker.discipline}.` });
  } else {
    criteria.push({ key: 'interest', label: 'Interessen', state: 'miss', detail: `Interessiert sich vor allem für ${sponsor.interests.slice(0, 2).join(' und ')}.` });
  }

  // Budget: overlap of the two ranges
  const lo = Math.max(seeker.budget.min, sponsor.budget.min);
  const hi = Math.min(seeker.budget.max, sponsor.budget.max);
  if (hi >= lo && hi - lo >= Math.min(1000, (seeker.budget.max - seeker.budget.min) / 3)) {
    criteria.push({ key: 'budget', label: 'Budget', state: 'match', detail: `Budget pro Partnerschaft passt zu Ihrem Rahmen.` });
  } else if (hi >= lo || sponsor.budget.max >= seeker.budget.min * 0.6) {
    criteria.push({ key: 'budget', label: 'Budget', state: 'partial', detail: `Eher für kleinere Beträge.` });
  } else {
    criteria.push({ key: 'budget', label: 'Budget', state: 'miss', detail: `Budget liegt unter Ihrem Rahmen.` });
  }

  const score = criteria.filter((c) => c.state === 'match').length;
  const sortValue = criteria.reduce((s, c) => s + value(c.state), 0) + (sponsor.open ? 0.1 : 0);
  return { seekerId: seeker.id, sponsorId: sponsor.id, criteria, score, sortValue };
}

export function matchesForSeeker(seeker: Seeker, sponsors: Sponsor[]): Match[] {
  return sponsors.map((s) => matchOf(seeker, s)).sort((a, b) => b.sortValue - a.sortValue);
}

export function matchesForSponsor(sponsor: Sponsor, seekers: Seeker[]): Match[] {
  return seekers
    .filter((s) => sponsor.supports.includes(s.kind))
    .map((s) => matchOf(s, sponsor))
    .sort((a, b) => b.sortValue - a.sortValue);
}

/** One short sentence: the strongest reason, for list rows. */
export function topReason(m: Match): string {
  const best = m.criteria.find((c) => c.key === 'interest' && c.state === 'match') ?? m.criteria.find((c) => c.state === 'match');
  return best ? best.detail : m.criteria[0].detail;
}
