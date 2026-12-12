// Unit tests of the stored-state check (src/lib/validate.ts). `npm test` in app/: node --test with Node's built-in
// type stripping, no build step. The seed is loaded through a small resolve hook, because the app's sources import
// without file extensions (Vite resolves them, Node does not).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { parseStoredState, STATE_VERSION } from '../src/lib/validate.ts';

registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (error) {
      if (specifier.startsWith('.') && !specifier.endsWith('.ts')) return next(`${specifier}.ts`, context);
      throw error;
    }
  },
});
const { seedState } = await import('../src/data/seed.ts');

/** The seed as it comes back from localStorage (JSON drops undefined fields). */
const stored = (patch: (s: any) => void = () => {}) => {
  const s = JSON.parse(JSON.stringify({ version: STATE_VERSION, ...seedState() }));
  patch(s);
  return s;
};

test('the seed passes, with and without a version field', () => {
  assert.deepEqual(parseStoredState(stored()), JSON.parse(JSON.stringify(seedState())));
  const old = stored((s) => delete s.version);
  assert.ok(parseStoredState(old));
});

test('a signed-in role and extra keys are fine; extra keys are dropped', () => {
  const out = parseStoredState(stored((s) => ((s.role = 'sponsor'), (s.extra = 1))));
  assert.equal(out?.role, 'sponsor');
  assert.ok(out && !('extra' in out) && !('version' in out));
});

test('not an object, or another version: rejected', () => {
  for (const raw of [null, 'x', 3, [], undefined]) assert.equal(parseStoredState(raw), null);
  assert.equal(parseStoredState(stored((s) => (s.version = 1))), null);
});

test('missing or mistyped fields: rejected', () => {
  const broken: ((s: any) => void)[] = [
    (s) => delete s.partnerships,
    (s) => (s.drafts = {}),
    (s) => (s.role = 'admin'),
    (s) => (s.autonomy = 'alles'),
    (s) => (s.saved = [1]),
    (s) => delete s.seekers[0].packages,
    (s) => (s.seekers[0].region = 'Bern'),
    (s) => (s.sponsors[0].budget = { min: '1' }),
    (s) => (s.partnerships[0].stage = 'irgendwo'),
    (s) => (s.partnerships[0].deliverables[0].done = 'ja'),
    (s) => (s.partnerships[0].timeline = null),
    (s) => (s.drafts[0].sources = 'Profil'),
    (s) => (s.tasks[0].role = undefined),
    (s) => (s.notifications[0].read = 0),
    (s) => (s.appointments[0].tentative = 'ja'),
  ];
  for (const [i, patch] of broken.entries()) assert.equal(parseStoredState(stored(patch)), null, `case ${i}`);
});

test('dangling references a view would crash on: rejected', () => {
  const broken: ((s: any) => void)[] = [
    (s) => (s.seekerId = 'gibtsnicht'),
    (s) => (s.sponsors = s.sponsors.filter((x: any) => x.id !== s.sponsorId)),
    (s) => (s.partnerships[0].sponsorId = 'gibtsnicht'),
    (s) => (s.partnerships[0].seekerId = 'gibtsnicht'),
    (s) => (s.drafts[0].sponsorId = 'gibtsnicht'),
    (s) => (s.drafts[0].partnershipId = 'gibtsnicht'),
    (s) => (s.appointments[0].partnershipId = 'gibtsnicht'),
  ];
  for (const [i, patch] of broken.entries()) assert.equal(parseStoredState(stored(patch)), null, `case ${i}`);
});

test('stale ids in the saved and hidden lists are dropped, not fatal', () => {
  const out = parseStoredState(stored((s) => ((s.saved = [...s.saved, 'weg']), (s.hidden = ['weg']), (s.sponsorSaved = ['weg']))));
  assert.ok(out);
  assert.ok(!out.saved.includes('weg'));
  assert.deepEqual(out.hidden, []);
  assert.deepEqual(out.sponsorSaved, []);
});
