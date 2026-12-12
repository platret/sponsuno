// One draft of the KI-Manager in its editor: recipient, editable subject and body, sources, rewrites, approval.
// Mobbin: Rox / Unify (AI draft beside the chat, To/Subject/Body), folk (e-mail card), Attio (suggested follow-ups).
// Instagram drafts are posts: channel, a required photo (drawn sample tiles in the prototype), caption ("Bildtext").
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, FileText, RotateCcw, Send, Trash2, Undo2 } from 'lucide-react';
import { Avatar, Dialog, KiMark, Link } from './ui';
import { KiLoop } from './KiLoop';
import { KIND_LABEL, avatarInitials, clean, formal, isPost, personal, personalLine, salutation, shorter, statusLabel } from './KiWriter';
import { navigate } from '../lib/router';
import { KI_PHOTOS_KEY, nowIso, uid, useStore } from '../lib/store';
import { num, relPast } from '../lib/format';
import type { Draft, DraftStatus } from '../data/types';
import { useToast } from './ui';

type Style = 'kuerzer' | 'persoenlicher' | 'formeller';
const STYLE_LABEL: Record<Style, string> = { kuerzer: 'Kürzer', persoenlicher: 'Persönlicher', formeller: 'Formeller' };
const NO_CHANGE: Record<Style, string> = {
  kuerzer: 'Kürzer geht es nicht, ohne Inhalt wegzulassen.',
  persoenlicher: 'Der Text ist schon persönlich formuliert.',
  formeller: 'Der Text ist schon formell formuliert.',
};

export function StatusTag({ status, post = false }: { status: DraftStatus; post?: boolean }) {
  const cls = status === 'neu' ? 'tag ki-tag-new' : status === 'gesendet' ? 'tag tag-ok' : status === 'verworfen' ? 'tag ki-tag-off' : 'tag';
  return <span className={cls}>{statusLabel(status, post)}</span>;
}

// ---------- Photo for Instagram posts ----------
// Three sample photos, drawn as simple shapes in the D1 tints. The choice is kept per draft in this browser
// (the data model has no photo field yet).
type PhotoId = 'apero' | 'team' | 'bande';
const PHOTOS: { id: PhotoId; label: string }[] = [
  { id: 'apero', label: 'Apéro Heimspiel' },
  { id: 'team', label: 'Team nach dem Spiel' },
  { id: 'bande', label: 'Logo an der Bande' },
];
const PHOTO_KEY = KI_PHOTOS_KEY;
function loadPhoto(draftId: string): PhotoId | null {
  try {
    const map = JSON.parse(localStorage.getItem(PHOTO_KEY) ?? '{}') as Record<string, unknown>;
    const id = map[draftId];
    // Only a known photo: anything else stored under the key is ignored
    return PHOTOS.find((p) => p.id === id)?.id ?? null;
  } catch {
    return null;
  }
}
function storePhoto(draftId: string, photo: PhotoId) {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(PHOTO_KEY) ?? '{}');
    const map = typeof stored === 'object' && stored !== null && !Array.isArray(stored) ? stored : {};
    localStorage.setItem(PHOTO_KEY, JSON.stringify({ ...map, [draftId]: photo }));
  } catch {
    /* storage blocked: the choice holds for this view */
  }
}

function PhotoArt({ id }: { id: PhotoId }) {
  return (
    <svg viewBox="0 0 100 100" className="ki-photo-art" aria-hidden="true">
      {id === 'apero' && (
        <>
          <rect width="100" height="100" className="ki-ph-amber" />
          <rect x="0" y="62" width="100" height="38" className="ki-ph-oat" />
          <rect x="14" y="50" width="72" height="6" className="ki-ph-ink" />
          <path d="M22 50 q8 -14 16 0 z" className="ki-ph-oat" />
          <path d="M42 50 q8 -14 16 0 z" className="ki-ph-oat" />
          <path d="M62 50 q8 -14 16 0 z" className="ki-ph-oat" />
          <rect x="24" y="72" width="10" height="16" className="ki-ph-sky" />
          <rect x="66" y="72" width="10" height="16" className="ki-ph-sky" />
        </>
      )}
      {id === 'team' && (
        <>
          <rect width="100" height="100" className="ki-ph-sky" />
          <rect x="0" y="78" width="100" height="22" className="ki-ph-oat" />
          {[12, 30, 48, 66, 84].map((x, i) => (
            <g key={x}>
              <rect x={x - 5} y={i % 2 ? 40 : 36} width="10" height="10" className="ki-ph-oat" />
              <rect x={x - 7} y={i % 2 ? 52 : 48} width="14" height="26" className={i === 2 ? 'ki-ph-amber' : 'ki-ph-ink'} />
            </g>
          ))}
        </>
      )}
      {id === 'bande' && (
        <>
          <rect width="100" height="100" className="ki-ph-oat" />
          <rect x="0" y="0" width="100" height="44" className="ki-ph-sky" />
          <rect x="6" y="50" width="88" height="20" className="ki-ph-ink" />
          <rect x="14" y="56" width="26" height="8" className="ki-ph-amber" />
          <rect x="46" y="58" width="40" height="4" className="ki-ph-oat" />
          <rect x="0" y="80" width="100" height="2" className="ki-ph-ink" />
        </>
      )}
    </svg>
  );
}

/** Where a source can be checked, if anywhere. */
function sourceLink(src: string, d: Draft): string | undefined {
  if (src.startsWith('Profil ')) return `/sponsoren/${d.sponsorId}`;
  if (/^Ihr(e)? (Paket|Reichweite|Angaben)/.test(src)) return '/profil';
  if (d.partnershipId && /Anfrage|Vereinbarung|Partnerschaft|Leistungen|Gegenleistungen/.test(src)) return `/partnerschaften/${d.partnershipId}`;
  return undefined;
}

export function KiDraft({
  draft,
  onWorking,
  onSent,
  nextOpenId,
}: {
  draft: Draft;
  onWorking: (what: string | null) => void;
  onSent: (text: string) => void;
  nextOpenId?: string;
}) {
  const { dispatch, me, sponsor, partnership } = useStore();
  const toast = useToast();
  const sp = sponsor(draft.sponsorId)!;
  const post = isPost(draft);
  const [photo, setPhoto] = useState<PhotoId | null>(() => (post ? loadPhoto(draft.id) : null));
  const needsPhoto = post && !photo;
  function pickPhoto(id: PhotoId) {
    setPhoto(id);
    storePhoto(draft.id, id);
  }
  const base = clean(draft.body);
  const editable = draft.status === 'neu' || draft.status === 'bearbeitet';

  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(base);
  const [history, setHistory] = useState<{ body: string; style: Style }[]>([]);
  const [writing, setWriting] = useState<Style | null>(null);
  const [confirm, setConfirm] = useState<'send' | 'discard' | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const area = useRef<HTMLTextAreaElement>(null);
  const subj = useRef<HTMLTextAreaElement>(null);

  const dirty = subject !== draft.subject || body !== base;

  // Autosize the body
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [body, editable]);
  useLayoutEffect(() => {
    const el = subj.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [subject, editable]);

  // Leaving the draft mid-rewrite: stop and let the status strip go quiet
  const working = useRef(onWorking);
  working.current = onWorking;
  useEffect(
    () => () => {
      if (timer.current) {
        window.clearTimeout(timer.current);
        working.current(null);
      }
    },
    [],
  );

  function rewrite(style: Style) {
    if (writing) return;
    setWriting(style);
    onWorking(`${STYLE_LABEL[style]} formulieren`);
    timer.current = window.setTimeout(() => {
      const next = style === 'kuerzer' ? shorter(body) : style === 'persoenlicher' ? personal(body, personalLine(me, sp, post)) : formal(body);
      timer.current = undefined;
      setWriting(null);
      onWorking(null);
      if (next === body) {
        toast(NO_CHANGE[style]);
        return;
      }
      setHistory((h) => [...h, { body, style }]);
      setBody(next);
    }, 850);
  }

  function undo() {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    setBody(last.body);
  }

  function save() {
    dispatch({ type: 'updateDraft', id: draft.id, subject, body });
    setHistory([]);
    toast('Gespeichert');
  }

  function send() {
    if (subject !== draft.subject || body !== draft.body) dispatch({ type: 'updateDraft', id: draft.id, subject, body });
    dispatch({ type: 'sendDraft', id: draft.id });
    setConfirm(null);
    toast(post ? 'Veröffentlicht (Prototyp).' : 'Gesendet (Prototyp). Ich trage die Antwort ein, sobald sie kommt.');
    onSent(post ? `Beitrag über ${sp.name} veröffentlicht` : `Gesendet an ${sp.contact.name}`);
  }

  function discard() {
    dispatch({ type: 'discardDraft', id: draft.id });
    setConfirm(null);
    toast('Entwurf verworfen. Nichts wurde gesendet.');
    if (nextOpenId) navigate(`/ki-manager/${nextOpenId}`);
  }

  function reopen() {
    const id = uid('k');
    dispatch({ type: 'addDraft', draft: { ...draft, id, body: base, status: 'neu', createdAt: nowIso() } });
    if (photo) storePhoto(id, photo);
    toast('Als neuer Entwurf übernommen');
    navigate(`/ki-manager/${id}`);
  }

  const sal = salutation(sp.contact.name);
  const p = draft.partnershipId ? partnership(draft.partnershipId) : undefined;
  // The thank-you post counts as the agreed counter-service; say so only when the partnership shows it as done
  const postDeliverable = post ? p?.deliverables.find((d) => d.done && /instagram|dank|beitrag/i.test(d.text)) : undefined;
  const photoLabel = PHOTOS.find((x) => x.id === photo)?.label;

  return (
    <article className="card ki-draft" aria-labelledby="ki-draft-title" aria-busy={writing ? true : undefined} data-post={post ? 'true' : undefined}>
      <header className="ki-draft-head">
        <div className="ki-draft-meta">
          <KiMark>
            {post ? 'Instagram-Beitrag' : KIND_LABEL[draft.kind]} · vorbereitet {relPast(draft.createdAt)}
          </KiMark>
          <StatusTag status={draft.status} post={post} />
        </div>
        <h2 id="ki-draft-title" className="sr-only">
          Entwurf: {draft.subject}
        </h2>
        <p className="ki-why">
          <span className="ki-why-label">Warum jetzt:</span> {draft.reason}
        </p>
      </header>

      {draft.status === 'gesendet' && (
        <div className="ki-done" role="status">
          <KiLoop state="erledigt" className="ki-done-loop" />
          <div>
            <p className="strong">{post ? 'Veröffentlicht (Prototyp)' : `Gesendet an ${sp.contact.name} (Prototyp)`}</p>
            <p className="muted small">
              {!post
                ? 'Ich trage die Antwort ein, sobald sie kommt. Bis dahin müssen Sie nichts tun.'
                : postDeliverable
                  ? `Die Gegenleistung «${postDeliverable.text}» ist in der Partnerschaft als erledigt erfasst, mit dem Beitrag als Nachweis.`
                  : p
                    ? 'Den Stand der Gegenleistungen sehen Sie in der Partnerschaft.'
                    : 'Der Beitrag ist auf Ihrem Vereinskonto.'}
            </p>
          </div>
          {draft.partnershipId && (
            <Link to={`/partnerschaften/${draft.partnershipId}`} className="link-arrow ki-done-link">
              {post && postDeliverable ? 'Gegenleistung ansehen' : 'Zur Partnerschaft'} <ArrowRight />
            </Link>
          )}
        </div>
      )}
      {draft.status === 'verworfen' && (
        <div className="ki-done ki-done-off" role="status">
          <div>
            <p className="strong">Verworfen. Nichts wurde gesendet.</p>
            <p className="muted small">Der Text bleibt hier zum Nachlesen.</p>
          </div>
          <button type="button" className="btn btn-ghost btn-sm ki-done-link" onClick={reopen}>
            <RotateCcw /> Wieder aufnehmen
          </button>
        </div>
      )}

      <div className="ki-fields">
        <div className="ki-field">
          <span className="ki-field-label">{post ? 'Kanal' : 'An'}</span>
          {post ? (
            <span className="ki-field-value">
              <span className="strong">Instagram</span>, Vereinskonto <span className="muted">· erwähnt {sp.name}</span>
            </span>
          ) : (
            <span className="ki-field-value ki-to">
              <Avatar initials={avatarInitials(sp)} tint={sp.tint} size="sm" />
              <span>
                <span className="strong">{sp.contact.name}</span>, {sp.name}
              </span>
              <Link to={`/sponsoren/${sp.id}`} className="ki-to-link">
                Profil
              </Link>
            </span>
          )}
        </div>
        {post && (
          <div className="ki-field ki-field-photo" role="group" aria-labelledby="ki-photo-label">
            <span className="ki-field-label" id="ki-photo-label">
              Foto
            </span>
            {editable ? (
              <div className="ki-photo-pick">
                <div className="ki-photos" role="radiogroup" aria-label="Foto wählen">
                  {PHOTOS.map((ph) => (
                    <button key={ph.id} type="button" role="radio" aria-checked={photo === ph.id} className="ki-photo" onClick={() => pickPhoto(ph.id)}>
                      <PhotoArt id={ph.id} />
                      <span className="ki-photo-label">{ph.label}</span>
                    </button>
                  ))}
                </div>
                <p className="ki-photo-hint">
                  {photo ? `Gewählt: «${photoLabel}». Beispielfotos im Prototyp.` : 'Pflicht für den Beitrag. Beispielfotos im Prototyp.'}
                </p>
              </div>
            ) : photo ? (
              <span className="ki-field-value ki-photo-chosen">
                <span className="ki-photo ki-photo-sm" aria-hidden="true">
                  <PhotoArt id={photo} />
                </span>
                «{photoLabel}»
              </span>
            ) : (
              <span className="ki-field-value muted">Kein Foto gewählt</span>
            )}
          </div>
        )}
        <label className="ki-field">
          <span className="ki-field-label">{post ? 'Interner Titel' : 'Betreff'}</span>
          {editable ? (
            <textarea
              ref={subj}
              rows={1}
              className="ki-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value.replace(/\n/g, ' '))}
              onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
            />
          ) : (
            <span className="ki-field-value strong">{draft.subject}</span>
          )}
        </label>
      </div>

      {editable && (
        <div className="ki-rewrite">
          <span className="ki-rewrite-label">Anders formulieren</span>
          <div className="ki-rewrite-btns">
            {(Object.keys(STYLE_LABEL) as Style[]).map((s) => (
              <button key={s} type="button" className="btn btn-ghost btn-sm" disabled={!!writing} onClick={() => rewrite(s)}>
                {STYLE_LABEL[s]}
              </button>
            ))}
          </div>
          <div className="ki-rewrite-state" aria-live="polite">
            {writing ? (
              <span className="ki-writing">
                <KiLoop state="arbeitet" /> Ich schreibe …
              </span>
            ) : history.length > 0 ? (
              <button type="button" className="btn btn-quiet btn-sm" onClick={undo}>
                <Undo2 /> Rückgängig ({STYLE_LABEL[history[history.length - 1].style]})
              </button>
            ) : null}
          </div>
        </div>
      )}

      <div className="ki-body-wrap" data-writing={writing ? 'true' : undefined}>
        {post && (
          <div className="ki-body-head">
            <span className="ki-body-label" id="ki-caption-label">
              Bildtext
            </span>
            <span className="ki-body-count num">{num(body.length)} / 2’200 Zeichen</span>
          </div>
        )}
        {editable ? (
          <textarea
            ref={area}
            className="ki-body"
            aria-label={post ? undefined : 'Text der Nachricht'}
            aria-labelledby={post ? 'ki-caption-label' : undefined}
            value={body}
            readOnly={!!writing}
            onChange={(e) => setBody(e.target.value)}
            spellCheck
            lang="de-CH"
          />
        ) : (
          <div className="ki-body ki-body-read">{base}</div>
        )}
      </div>

      <div className="ki-sources">
        <span className="ki-rewrite-label">Quellen</span>
        <ul className="ki-source-list">
          {draft.sources.map((s) => {
            const to = sourceLink(s, draft);
            return (
              <li key={s}>
                {to ? (
                  <Link to={to} className="ki-source" title="Quelle ansehen">
                    <FileText /> {s}
                  </Link>
                ) : (
                  <span className="ki-source">
                    <FileText /> {s}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <p className="ki-sources-note">Jede Angabe im Text stammt aus diesen Quellen. Fehlt eine Zahl, lasse ich sie weg.</p>
      </div>

      {editable && (
        <footer className="ki-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setConfirm('send')}
            disabled={!!writing || !body.trim() || needsPhoto}
            aria-describedby={needsPhoto ? 'ki-photo-needed' : undefined}
          >
            <Send /> {post ? 'Prüfen und veröffentlichen' : 'Prüfen und senden'}
          </button>
          <button type="button" className={`btn btn-ghost${dirty ? '' : ' ki-saved'}`} onClick={save} disabled={!dirty || !!writing}>
            {dirty ? 'Speichern' : 'Gespeichert'}
          </button>
          <button type="button" className="btn btn-quiet ki-discard" onClick={() => setConfirm('discard')}>
            <Trash2 /> <span className="ki-discard-label">Verwerfen</span>
          </button>
          {needsPhoto && (
            <p className="ki-actions-note" id="ki-photo-needed">
              Wählen Sie zuerst ein Foto, dann können Sie veröffentlichen.
            </p>
          )}
        </footer>
      )}

      {confirm === 'send' && (
        <Dialog
          title={post ? 'Beitrag veröffentlichen?' : 'Nachricht senden?'}
          onClose={() => setConfirm(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirm(null)}>
                Abbrechen
              </button>
              <button type="button" className="btn btn-primary" onClick={send}>
                <Send /> {post ? 'Veröffentlichen' : 'Senden'}
              </button>
            </>
          }
        >
          <div className="ki-confirm-to">
            <Avatar initials={avatarInitials(sp)} tint={sp.tint} />
            <div>
              <p className="strong">{post ? 'Instagram, Vereinskonto' : sp.contact.name}</p>
              <p className="muted small">{post ? `erwähnt ${sp.name}` : `${sp.contact.role}, ${sp.name}`}</p>
            </div>
          </div>
          <dl className="facts">
            {post ? (
              <div>
                <dt>Foto</dt>
                <dd>«{photoLabel}»</dd>
              </div>
            ) : (
              <div>
                <dt>Betreff</dt>
                <dd>{subject}</dd>
              </div>
            )}
            <div>
              <dt>Art</dt>
              <dd>{post ? 'Dankesbeitrag' : KIND_LABEL[draft.kind]}</dd>
            </div>
            <div>
              <dt>Quellen</dt>
              <dd>
                <ul className="ki-confirm-sources">
                  {draft.sources.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
          <p className="ki-proto-note">
            Ich sende nichts ohne Ihre Freigabe: Im fertigen Produkt{' '}
            {post
              ? 'erscheint der Beitrag erst nach diesem Tippen auf Ihrem Vereinskonto'
              : `geht die Nachricht erst nach diesem Tippen von Ihrer Adresse an ${sal}`}
            . Im Prototyp verlässt nichts Ihren Browser.
          </p>
        </Dialog>
      )}

      {confirm === 'discard' && (
        <Dialog
          title="Entwurf verwerfen?"
          description="Sie finden ihn danach unter «Verworfen» und können ihn wieder aufnehmen."
          onClose={() => setConfirm(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirm(null)}>
                Behalten
              </button>
              <button type="button" className="btn btn-danger" onClick={discard}>
                <Trash2 /> Verwerfen
              </button>
            </>
          }
        >
          <p className="small">
            «{subject}» an {sp.name}. Nichts davon wird gesendet.
          </p>
        </Dialog>
      )}
    </article>
  );
}
