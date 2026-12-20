// Checks the built site in dist/ (run after `npm run build`): `npm run check:dist`. Plain Node, no dependencies.
// Fails with a list of problems when
// - an indexable page lacks exactly one <h1>, a <title>, a meta description or a canonical matching its path on
//   https://sponsuno.ch/ (404.html and the waitlist confirmation are exempt; so is the client-only demo when it is
//   built again), or carries noindex
// - one of those noindex pages lacks <meta name="robots" content="noindex">, or is missing
// - a URL in dist/sitemap.xml has no page in dist/ or is a noindex page, or an indexable page is missing from the sitemap
// - an internal href/src (links, assets, srcset, og:image) does not resolve to a file in dist/, or an #anchor does
//   not exist in the target page (pages rendered only in the browser, like the parked demo's hash routes, are skipped)
// - a JSON-LD block is not valid JSON
// - a page other than the landing page (and the parked demo) loads a script file (the static pages ship no JavaScript by
//   design: scripts/prerender.mjs drops their empty module; inline scripts in the head are fine)
// - a script the landing page loads (module script, modulepreloads and their static imports) contains text of the legal
//   pages or the 404 page
// - 404.html, which is served under any URL, uses a relative URL
// - the text of a page or a script uses a character outside the core font subset (scripts/font-glyphs.mjs): it would
//   load an extra font file the page does not preload, or render in a system font
// - dist/_headers misses the immutable rule of a file in dist/assets/, gives a splat rule a long cache (it would cover
//   the 404 page too), names a file that does not exist, makes an unhashed file immutable, or has over 100 rules
// - dist/_redirects (the old URLs of the parked pages) is missing, has a malformed line, redirects a path that exists in
//   dist/ (it would hide a published page or file), points to a page that does not exist, or breaks Cloudflare's limits
// - the landing page's initial JS or CSS, the demo's initial JS (when built) or a static page's CSS exceeds its size budget
//   (scripts/dist-size.mjs; a size table is printed on every run)
import { readdir, readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { CORE_POINTS, EXTRA_POINTS, FALLBACK_OK } from './font-glyphs.mjs';
import { checkSizes, initialScripts } from './dist-size.mjs';

const SITE_URL = 'https://sponsuno.ch/';
const SITE_ORIGIN = new URL(SITE_URL).origin;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');

/** The Umami tracker (cookieless statistics), allowed on every page when the build has VITE_UMAMI_WEBSITE_ID. */
const UMAMI_SRC = 'https://cloud.umami.is/script.js';

/** Pages that may load JavaScript files (relative to dist/). The demo is parked (not built); add
    'demo/index.html' here and to NOINDEX_PAGES again when it comes back. */
const SCRIPT_PAGES = new Set(['index.html']);
/** Pages exempt from the SEO head checks; they must carry noindex instead (pages.ts: index: false). */
const NOINDEX_PAGES = new Set(['404.html', 'warteliste/bestaetigt/index.html']);

const problems = [];
const fail = (file, message) => problems.push(`dist/${file}: ${message}`);

async function exists(file) {
  try {
    return (await stat(file)).isFile();
  } catch {
    return false;
  }
}

async function isDir(dir) {
  try {
    return (await stat(dir)).isDirectory();
  } catch {
    return false;
  }
}

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(full)));
    else if (entry.name.endsWith('.html')) out.push(path.relative(dist, full).split(path.sep).join('/'));
  }
  return out.sort();
}

// --- Minimal HTML reading (the build output is regular, but inline scripts and comments may contain anything) ---

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (value) =>
  value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code) => {
    if (code[0] === '#') return String.fromCodePoint(code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10));
    return ENTITIES[code.toLowerCase()] ?? match;
  });

const tagPattern = /<([a-zA-Z][\w:-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/g;
const attrPattern = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function attributes(source) {
  const attrs = {};
  for (const [, name, dq, sq, bare] of source.matchAll(attrPattern)) attrs[name.toLowerCase()] = decode(dq ?? sq ?? bare ?? '');
  return attrs;
}

/** Scripts (with their attributes and body) and every other tag; script/style bodies and comments are not scanned. */
function parse(html) {
  const scripts = [];
  const body = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi, (_, name, attrs, content) => {
      if (name.toLowerCase() === 'script') scripts.push({ attrs: attributes(attrs), content });
      return `<${name}${attrs}></${name}>`;
    });
  const tags = [...body.matchAll(tagPattern)].map(([, name, attrs]) => ({ name: name.toLowerCase(), attrs: attributes(attrs ?? '') }));
  const title = body.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1].trim() ?? '';
  const text = decode(body.replace(/<[^>]*>/g, ' '));
  return { scripts, tags, title, text };
}

/** URL path of a page in dist/: index.html → /, kosten/index.html → /kosten/, 404.html → /404.html */
const pagePath = (file) => `/${file.replace(/(^|\/)index\.html$/, '$1')}`;

/** True when the page's content is rendered only in the browser (empty #root), so its ids are not in the HTML. */
const clientRendered = (html) => /<div id="root"[^>]*>\s*<\/div>/.test(html);

// --- Read every page ---

if (!(await isDir(dist))) {
  console.error('dist/ not found: run `npm run build` first.');
  process.exit(1);
}

const files = await htmlFiles(dist);
const pages = new Map();
for (const file of files) {
  const html = await readFile(path.join(dist, file), 'utf8');
  const parsed = parse(html);
  const ids = new Set();
  for (const { name, attrs } of parsed.tags) {
    if (attrs.id) ids.add(attrs.id);
    if (name === 'a' && attrs.name) ids.add(attrs.name);
  }
  pages.set(file, { ...parsed, ids, clientRendered: clientRendered(html) });
}

for (const file of NOINDEX_PAGES) if (!pages.has(file)) fail(file, 'missing (listed in NOINDEX_PAGES of scripts/check-dist.mjs)');

const meta = (tags, key, value) => tags.find((t) => t.name === 'meta' && t.attrs[key]?.toLowerCase() === value)?.attrs.content;
const noindex = (tags) => /\bnoindex\b/i.test(meta(tags, 'name', 'robots') ?? '');

// --- Head and structure of every page ---

const canonicalPages = new Set();
for (const [file, { tags, title, scripts }] of pages) {
  if (!title) fail(file, 'missing or empty <title>');

  if (NOINDEX_PAGES.has(file)) {
    if (!noindex(tags)) fail(file, 'needs <meta name="robots" content="noindex">');
  } else {
    const h1 = tags.filter((t) => t.name === 'h1').length;
    if (h1 !== 1) fail(file, `has ${h1} <h1> elements, expected exactly 1`);
    if (!meta(tags, 'name', 'description')?.trim()) fail(file, 'missing or empty <meta name="description">');
    if (noindex(tags)) fail(file, 'is an indexable page but has robots noindex');
    const canonicals = tags.filter((t) => t.name === 'link' && t.attrs.rel?.toLowerCase().split(/\s+/).includes('canonical'));
    const expected = new URL(pagePath(file), SITE_URL).href;
    if (canonicals.length !== 1) fail(file, `has ${canonicals.length} canonical links, expected 1 (${expected})`);
    else if (canonicals[0].attrs.href !== expected) fail(file, `canonical is ${canonicals[0].attrs.href}, expected ${expected}`);
    else canonicalPages.add(expected);
  }

  for (const { attrs, content } of scripts) {
    if (attrs.type?.toLowerCase() === 'application/ld+json') {
      try {
        JSON.parse(content);
      } catch (error) {
        fail(file, `JSON-LD block does not parse: ${error.message}`);
      }
    }
    // The one external script every page may load: Umami statistics (analyticsTags in src/entry-server.tsx)
    if (attrs.src === UMAMI_SRC) {
      if (attrs.defer === undefined) fail(file, `loads ${attrs.src} without defer (it must never block the page)`);
      if (attrs['data-domains'] !== 'sponsuno.ch') fail(file, `loads ${attrs.src} without data-domains="sponsuno.ch"`);
      continue;
    }
    if (attrs.src !== undefined && !SCRIPT_PAGES.has(file)) {
      fail(file, `loads the script ${attrs.src}, but static pages ship no JavaScript (inline scripts are fine; see the empty-module drop in scripts/prerender.mjs)`);
    }
  }
  if (!SCRIPT_PAGES.has(file)) {
    for (const { name, attrs } of tags) {
      if (name === 'link' && attrs.rel?.toLowerCase().split(/\s+/).includes('modulepreload')) {
        fail(file, `preloads the module ${attrs.href}, but static pages ship no JavaScript`);
      }
    }
  }
}

// --- Landing page JavaScript carries no text of other pages ---
// The landing page bundle imports content.ts; a dynamic lookup (guides[id]) or a read of `legal` makes the bundler keep
// whole objects, which ships guide or legal text to every visitor (fixed 2026-11-10: guideTitles, contact). Each
// marker must stay on its page (else pick a new one) and must not appear in a script the landing page loads. The parked
// guides and /fuer-firmen/ had markers here too ('Sponsoring ist ein Austausch', 'Klären Sie vor dem ersten Satz drei
// Dinge', 'Wozu ein Dossier, und wann eine kurze Mail reicht', 'Instrumente, Kostüme und Technik als Sachleistung',
// 'Was Vereine, Sportlerinnen und Sportler bieten'): add a page's line again when it is built again.

const FOREIGN_TEXT = [
  ['datenschutz/index.html', 'Rechtsgrundlage'],
  ['preise/index.html', 'mindestens CHF 50'],
  ['impressum/index.html', 'SIL Open Font'],
  ['404.html', 'Diese Seite gibt es nicht'],
];
const home = pages.get('index.html');
if (home) {
  const homeScripts = await initialScripts(dist, home.tags, home.scripts);
  const sources = await Promise.all(homeScripts.map(async (src) => [src, await readFile(path.join(dist, src), 'utf8').catch(() => '')]));
  for (const [file, marker] of FOREIGN_TEXT) {
    const page = await readFile(path.join(dist, file), 'utf8').catch(() => '');
    if (!page.includes(marker)) fail(file, `no longer contains "${marker}": pick another marker in FOREIGN_TEXT (scripts/check-dist.mjs)`);
    for (const [src, code] of sources) {
      if (code.includes(marker)) fail('index.html', `loads ${src}, which contains "${marker}" (text of dist/${file}; see FOREIGN_TEXT in scripts/check-dist.mjs)`);
    }
  }
}

// --- Characters outside the core font subset ---
// Every page preloads only the core subset of each face (src/styles/fonts.css, generated by scripts/subset-fonts.mjs).
// A character from the extra subset in the site's own text makes the browser fetch one more font file late; one
// outside both renders in a system font. Checked: the text nodes of every page and the strings of every script (the
// demo renders in the browser). Fix: add the character to CORE in scripts/font-glyphs.mjs and run `npm run fonts`.

const glyphProblems = new Map();
const checkGlyphs = (where, text) => {
  for (const ch of new Set(text)) {
    const cp = ch.codePointAt(0);
    if (cp < 0x7f || CORE_POINTS.has(cp) || FALLBACK_OK.includes(ch)) continue;
    const kind = EXTRA_POINTS.has(cp) ? 'is only in the extra font subset' : 'is in no font subset';
    const key = `${where}: U+${cp.toString(16).toUpperCase().padStart(4, '0')} "${ch}" ${kind}`;
    glyphProblems.set(key, true);
  }
};
for (const [file, { text, title }] of pages) checkGlyphs(`dist/${file}`, `${title} ${text}`);
for (const entry of await readdir(path.join(dist, 'assets'))) {
  if (entry.endsWith('.js')) checkGlyphs(`dist/assets/${entry}`, await readFile(path.join(dist, 'assets', entry), 'utf8'));
}
for (const key of glyphProblems.keys()) problems.push(`${key} (add it to CORE in scripts/font-glyphs.mjs, then npm run fonts)`);

// --- Sitemap ---

const sitemapFile = path.join(dist, 'sitemap.xml');
if (!(await exists(sitemapFile))) {
  problems.push('dist/sitemap.xml: missing');
} else {
  const locs = [...(await readFile(sitemapFile, 'utf8')).matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((m) => decode(m[1]));
  if (!locs.length) problems.push('dist/sitemap.xml: no <loc> entries');
  for (const loc of locs) {
    if (!loc.startsWith(SITE_URL)) {
      problems.push(`dist/sitemap.xml: ${loc} is not on ${SITE_URL}`);
      continue;
    }
    const { pathname } = new URL(loc);
    const file = decodeURIComponent(pathname.slice(1)) + (pathname.endsWith('/') ? 'index.html' : '');
    if (!pages.has(file)) problems.push(`dist/sitemap.xml: ${loc} has no page (dist/${file} missing)`);
    else if (NOINDEX_PAGES.has(file)) problems.push(`dist/sitemap.xml: ${loc} is a noindex page`);
  }
  for (const url of canonicalPages) if (!locs.includes(url)) problems.push(`dist/sitemap.xml: indexable page ${url} is missing`);
}

// --- Internal links and assets ---

/** Every URL a tag points to: href, src, srcset, poster, and the share image in og:image / twitter:image. */
function urlsOf({ name, attrs }) {
  const urls = [];
  for (const key of ['href', 'xlink:href', 'src', 'poster']) if (attrs[key] !== undefined) urls.push(attrs[key]);
  for (const key of ['srcset', 'imagesrcset']) {
    if (attrs[key]) urls.push(...attrs[key].split(',').map((part) => part.trim().split(/\s+/)[0]).filter(Boolean));
  }
  const property = (attrs.property ?? attrs.name ?? '').toLowerCase();
  if (name === 'meta' && /^(og|twitter):(image|url)$/.test(property) && attrs.content) urls.push(attrs.content);
  return urls;
}

const SKIP_SCHEME = /^(mailto|tel|sms|javascript|data|blob):/i;

for (const [file, { tags, ids }] of pages) {
  const base = new URL(pagePath(file), SITE_URL);
  for (const tag of tags) {
    for (const raw of urlsOf(tag)) {
      const href = raw.trim();
      if (!href || SKIP_SCHEME.test(href)) continue;
      let url;
      try {
        url = new URL(href, base);
      } catch {
        fail(file, `invalid URL "${href}"`);
        continue;
      }
      if (url.origin !== SITE_ORIGIN) continue; // external link

      // 404.html is served under every unknown URL, so a relative URL in it would resolve against that URL
      if (file === '404.html' && !/^(\/|#|[a-z][a-z\d+.-]*:)/i.test(href)) fail(file, `relative URL "${href}" (use an absolute path)`);

      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        fail(file, `badly encoded URL "${href}"`);
        continue;
      }
      let target = pathname.slice(1);
      if (target === '' || target.endsWith('/')) target += 'index.html';
      if (!(await exists(path.join(dist, target)))) {
        if (await exists(path.join(dist, target, 'index.html'))) {
          fail(file, `<${tag.name}> "${href}" needs a trailing slash (Cloudflare answers ${pathname} with a redirect)`);
        } else {
          fail(file, `<${tag.name}> "${href}" points to dist/${target}, which does not exist`);
        }
        continue;
      }

      const hash = url.hash.slice(1);
      // Only fragments that name an element: not empty, not a hash route (#/partner), not a text fragment (#:~:text=)
      if (!hash || hash.startsWith('/') || hash.startsWith(':~:')) continue;
      const targetPage = target === file ? { ids, clientRendered: false } : pages.get(target);
      if (!targetPage || targetPage.clientRendered) continue; // not an HTML page, or ids only exist in the browser
      let id;
      try {
        id = decodeURIComponent(hash);
      } catch {
        id = hash;
      }
      // #top scrolls to the top of the page even without such an element (HTML spec)
      if (!targetPage.ids.has(id) && id.toLowerCase() !== 'top') {
        fail(file, `<${tag.name}> "${href}": no element with id="${id}" in dist/${target}`);
      }
    }
  }
}

// --- Cache rules (dist/_headers) ---
// Cloudflare applies a _headers rule by request path, whatever the status. So a long cache only on exact paths of files
// that exist: every file in dist/assets/ has its own immutable rule (written by scripts/prerender.mjs), no splat rule
// sets Cache-Control (it would also cover the 404 page served for a missing file under it), every exact-path rule
// names a file in dist/, and the file stays within Cloudflare's 100 rules.

const headersFile = path.join(dist, '_headers');
if (!(await exists(headersFile))) {
  problems.push('dist/_headers: missing');
} else {
  const rules = [];
  for (const line of (await readFile(headersFile, 'utf8')).split('\n')) {
    if (line.startsWith('/')) rules.push({ path: line.trim(), headers: [] });
    else if (/^\s+\S/.test(line) && !line.trim().startsWith('#') && rules.length) rules.at(-1).headers.push(line.trim());
  }
  if (rules.length > 100) problems.push(`dist/_headers: ${rules.length} rules, Cloudflare allows 100`);
  const IMMUTABLE = 'Cache-Control: public, max-age=31536000, immutable';
  for (const { path: rulePath, headers } of rules) {
    const cache = headers.find((h) => /^cache-control:/i.test(h));
    if (!cache) continue;
    if (rulePath.includes('*') || rulePath.includes('/:')) {
      if (/immutable|max-age=(\d{6,}|[2-9]\d{4,})/i.test(cache)) problems.push(`dist/_headers: ${rulePath} gives a long cache to every URL under it, the 404 page included: list the files instead`);
      continue;
    }
    if (!(await exists(path.join(dist, decodeURIComponent(rulePath.slice(1)))))) problems.push(`dist/_headers: ${rulePath} has a Cache-Control rule, but dist${rulePath} does not exist`);
    if (cache.includes('immutable') && !rulePath.startsWith('/assets/')) problems.push(`dist/_headers: ${rulePath} is not a hashed file, it must not be immutable`);
  }
  for (const entry of await readdir(path.join(dist, 'assets'))) {
    const rule = rules.find((r) => r.path === `/assets/${entry}`);
    if (!rule?.headers.includes(IMMUTABLE)) problems.push(`dist/_headers: no "${IMMUTABLE}" rule for /assets/${entry} (scripts/prerender.mjs writes them)`);
  }
}

// --- Redirects (dist/_redirects, copied from public/) ---
// Old URLs of the parked pages go to the homepage (301). A redirect wins over an asset on Cloudflare, so a source that
// exists in dist/ would hide a published page or file: that fails here (drop the line when a page comes back).

const redirectsFile = path.join(dist, '_redirects');
if (!(await exists(redirectsFile))) {
  problems.push('dist/_redirects: missing (public/_redirects)');
} else {
  let statics = 0;
  let dynamics = 0;
  const sources = new Set();
  for (const [i, raw] of (await readFile(redirectsFile, 'utf8')).split('\n').entries()) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const where = `dist/_redirects line ${i + 1}`;
    const [source, target, status, ...rest] = line.split(/\s+/);
    if (rest.length || !status || !source.startsWith('/') || !['301', '302', '303', '307', '308'].includes(status)) {
      problems.push(`${where}: expected "<source> <destination> <301|302|303|307|308>", got "${line}"`);
      continue;
    }
    if (sources.has(source)) problems.push(`${where}: ${source} is redirected twice (only the first line applies)`);
    sources.add(source);
    const dynamic = source.includes('*') || source.includes('/:');
    if (dynamic) dynamics++;
    else if (dynamics) problems.push(`${where}: static redirect ${source} after a splat rule (static rules go first)`);
    else statics++;
    if (line.length > 1000) problems.push(`${where}: longer than 1000 characters`);
    // The source must not exist in dist/
    const prefix = source.replace(/\*.*$/, '').slice(1);
    if (dynamic) {
      if (await isDir(path.join(dist, prefix))) problems.push(`${where}: ${source} covers dist/${prefix}, which exists`);
    } else {
      const file = prefix === '' || prefix.endsWith('/') ? `${prefix}index.html` : prefix;
      if ((await exists(path.join(dist, file))) || (await exists(path.join(dist, file, 'index.html')))) {
        problems.push(`${where}: ${source} would hide dist/${file}, which exists`);
      }
    }
    // The destination must be a page of the site
    if (!target.startsWith('/') || target.includes(':')) {
      problems.push(`${where}: destination ${target} is not a path on the site`);
    } else {
      const dest = new URL(target, SITE_URL).pathname.slice(1);
      const file = dest === '' || dest.endsWith('/') ? `${dest}index.html` : dest;
      if (!(await exists(path.join(dist, file)))) problems.push(`${where}: destination ${target} has no file in dist/`);
    }
  }
  if (statics > 2000 || dynamics > 100) problems.push(`dist/_redirects: ${statics} static and ${dynamics} splat rules, Cloudflare allows 2000 and 100`);
}

// --- Size budget (scripts/dist-size.mjs) ---

const sizes = await checkSizes(dist, pages);
problems.push(...sizes.problems);
console.log(`${sizes.rows.join('\n')}\n`);

// --- Report ---

if (problems.length) {
  console.error(`check-dist: ${problems.length} problem${problems.length === 1 ? '' : 's'} in dist/\n`);
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error('');
  process.exit(1);
}
console.log(`check-dist: ${files.length} HTML pages OK (head tags, sitemap, internal links and anchors, JSON-LD, no scripts on static pages, no other pages' text in the landing page JS, all text in the core font subset, cache rules, redirects, size budget)`);
