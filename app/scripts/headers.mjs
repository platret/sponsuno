// Post-build step (npm run build): writes one exact-path immutable cache rule per file in dist/assets/ into
// dist/_headers, in place of the "#assets-cache-rules" marker from public/_headers. Same approach as the website
// (../scripts/prerender.mjs): a splat (/assets/*) would also mark the SPA fallback (index.html, served for a missing
// /assets/ URL) immutable for a year.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dist = path.join(import.meta.dirname, '..', 'dist');
const headersFile = path.join(dist, '_headers');
const MARKER = '#assets-cache-rules';
const MAX_RULES = 100; // Cloudflare Workers static assets: at most 100 rules per _headers file

const headers = await readFile(headersFile, 'utf8');
if (!headers.includes(MARKER)) throw new Error(`${MARKER} marker not found in public/_headers`);
if (/^\/assets\/\*/m.test(headers)) throw new Error('public/_headers must not have an /assets/* splat (see the comment there)');

const files = (await readdir(path.join(dist, 'assets'))).sort();
const rules = files.map((file) => `/assets/${file}\n  Cache-Control: public, max-age=31536000, immutable`).join('\n');
const out = headers.replace(MARKER, () => rules);
const count = out.split('\n').filter((line) => line.startsWith('/')).length;
if (count > MAX_RULES) throw new Error(`dist/_headers has ${count} rules, Cloudflare allows ${MAX_RULES}: fewer files in dist/assets/`);

await writeFile(headersFile, out);
console.log(`Wrote dist/_headers (${files.length} immutable asset rules, ${count} rules in all)`);
