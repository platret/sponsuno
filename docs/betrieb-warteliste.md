# Betrieb der Warteliste

Anleitung für das Team: wie ihr seht, ob die Anmeldung über die Website funktioniert, und was bei einer Störung zu tun ist. Die Einrichtung von Brevo steht in `team/warteliste-setup.md`, die E-Mails in `emails/README.md`. Technik: `worker/health.ts`, AGENTS.md → «Waitlist route» und «Deploy».

## Worum es geht

Die Warteliste läuft seit dem 17. November 2026: Das Formular schickt Anmeldungen an `POST /api/warteliste` (Cloudflare Worker), der Worker ruft Brevo mit dem API-Schlüssel auf, Brevo schickt die Bestätigungs-E-Mail.

Das bekannte Risiko: Brevo kann einen API-Schlüssel auf die IP-Adressen beschränken, die es in den ersten 30 Tagen sieht (Settings → Security → Authorized IPs). Der Worker hat keine feste IP-Adresse. Etwa ab dem 17. Dezember 2026 kann Brevo deshalb Anfragen mit 401 ablehnen. Das Formular zeigt dann eine Fehlermeldung, und weil bei Cloudflare keine Protokolle eingeschaltet sind, merkt es sonst niemand.

Darum gibt es einen Wächter:

- Alle 6 Stunden (UTC 00, 06, 12, 18 Uhr) fragt der Worker bei Brevo das eigene Konto ab (`GET /v3/account`). Das kostet keine E-Mail und ändert nichts.
- Lehnt Brevo eine echte Anmeldung wegen des Schlüssels ab (401 oder 403), hält der Worker das sofort fest, ohne weitere Anfrage an Brevo.
- Das Ergebnis steht öffentlich unter **https://sponsuno.ch/api/status**. Dort steht nichts über Besucherinnen und Besucher, und ein Aufruf fragt nicht bei Brevo nach.

## /api/status lesen

Die Seite antwortet mit einer Zeile JSON, zum Beispiel:

```json
{ "ok": true, "brevo": "ok", "checkedAt": "2026-12-12T06:00:01.234Z" }
```

| `brevo` | HTTP-Status | Bedeutung | Was tun |
|---|---|---|---|
| `ok` | 200 | Brevo hat den Schlüssel bei der letzten Prüfung angenommen. | Nichts. |
| `unknown`, `checkedAt` ist `null` | 200 | Noch keine Prüfung seit dem ersten Deploy des Wächters (spätestens nach 6 Stunden gibt es eine). Auch auf PR-Vorschauen, dort läuft keine Prüfung. | Nichts. Steht es einen Tag nach dem Deploy immer noch so da, Claude fragen. |
| `unknown` mit Datum | 503 | Die letzte erfolgreiche Prüfung ist älter als 13 Stunden: Der Wächter selbst läuft nicht mehr. | Claude fragen (Cron Trigger im Cloudflare-Dashboard: Worker `sponsuno` → Settings → Trigger Events). |
| `auth_failed` | 503 | Brevo lehnt den Schlüssel ab (401 oder 403). Fast sicher die IP-Sperre oder ein gelöschter Schlüssel. **Anmeldungen schlagen fehl.** | Abschnitt «auth_failed» unten. |
| `error` | 503 | Brevo hat anders geantwortet (z. B. 500) oder nicht innerhalb von 8 Sekunden. Oft eine kurze Störung bei Brevo. | Status von Brevo prüfen (https://status.brevo.com). Bleibt es bei der nächsten Prüfung (6 Stunden später) so: Claude fragen. |
| `not_configured` | 503 | Dem Worker fehlt der Schlüssel `BREVO_API_KEY` oder eine ID. Das Formular bietet dann den E-Mail-Weg an. | Schlüssel neu setzen (siehe «Schlüssel wechseln»). |

`checkedAt` ist die Zeit der letzten Beobachtung in UTC (Schweizer Zeit im Winter: plus eine Stunde). Eine erfolgreiche Anmeldung ändert sie nicht, nur die Prüfung alle 6 Stunden und ein Wechsel des Zustands. Löst eine Anmeldung den Wechsel aus, steht dort nur die volle Stunde (die Seite ist öffentlich).

Gut zu wissen: Der Zustand zeigt die **letzte** Beobachtung. Klappt die Prüfung an einem Cloudflare-Standort und scheitert eine Anmeldung an einem anderen, kann er zwischen `ok` und `auth_failed` wechseln. Auch ein einzelner roter Ausschlag ist deshalb ernst zu nehmen.

## Überwachung einrichten (einmalig, Team)

Ein kostenloser Uptime-Dienst ruft die Statusseite alle paar Minuten auf und schickt eine E-Mail, sobald sie nicht mehr mit 200 antwortet. Das Konto legt das Team an (nicht Claude); Vorschlag: UptimeRobot (Gratisplan) oder Better Stack (Gratisplan). Preise und Grenzen auf deren Websites nachsehen.

1. Konto anlegen, am besten mit `hello@sponsuno.ch`, damit es nicht an einer Person hängt.
2. Neuer Monitor: Typ **HTTP(s)**, URL `https://sponsuno.ch/api/status`, Intervall 5 Minuten (oder das kürzeste im Gratisplan).
3. Als Fehler gilt jede Antwort ausser 200 (Standard). Wer es genauer will: zusätzlich Schlüsselwort `"ok":true` verlangen; dann meldet der Monitor auch den Zustand direkt nach einem Deploy (`unknown`, 200) als Fehler.
4. Alarm per E-Mail an `hello@sponsuno.ch`. Wer will, ergänzt eine zweite Adresse aus dem Team.
5. Test: Im Monitor die Anfrage einmal von Hand auslösen und prüfen, dass er grün ist.

Die Statusseite sagt nichts über die Website selbst. Fällt sponsuno.ch ganz aus, antwortet sie auch nicht, und der Monitor meldet das ebenfalls.

## auth_failed: Brevo lehnt den Schlüssel ab

Folge: Jede Anmeldung über das Formular endet mit einer Fehlermeldung (Antwort 502). Niemand wird eingetragen. Zwei Wege, beide in Brevo:

**Weg A: IP-Sperre für den Schlüssel ausschalten** (schnell, empfohlen, wenn das Team einverstanden ist)

1. Brevo → **Settings → Security → Authorized IPs** (Menünamen können sich bei Brevo leicht ändern).
2. Die Sperre für API-Schlüssel ausschalten oder den Schlüssel des Workers davon ausnehmen. Eine Liste fester IP-Adressen hilft nicht: Cloudflare-Worker wechseln ihre ausgehenden Adressen.
3. Statusseite nach der nächsten Prüfung ansehen (höchstens 6 Stunden) oder sofort selbst eine Testanmeldung über das Formular machen: Klappt sie, springt der Zustand auf `ok`.

**Weg B: Neuen Schlüssel anlegen** (wenn der alte gelöscht oder unsicher ist)

1. Brevo → **Settings → SMTP & API → API Keys → Generate a new API key**. Name zum Beispiel «Worker sponsuno 2026-12». Den Schlüssel nur in die Zwischenablage kopieren, nirgends speichern oder verschicken, auch nicht an Claude.
2. Im Repo-Ordner: `npx wrangler secret put BREVO_API_KEY` und den Schlüssel einfügen (oder Cloudflare-Dashboard: Worker `sponsuno` → Settings → Variables and Secrets). Gilt sofort, ohne Deploy.
3. Testanmeldung über das Formular, dann den alten Schlüssel in Brevo löschen.
4. Achtung: Ist die IP-Sperre noch an, lernt Brevo für den neuen Schlüssel wieder 30 Tage lang Adressen, und das Problem kommt zurück. Darum zusätzlich Weg A.

Bis das gelöst ist, erreichen Interessierte das Team über `hello@sponsuno.ch`. Das Formular wechselt bei 502 nicht von selbst auf den E-Mail-Weg (nur bei `not_configured`).

## Schlüssel wechseln (Rotation)

Wann: wenn jemand das Team verlässt, der den Schlüssel gesehen hat, wenn er irgendwo aufgetaucht sein könnte (Chat, Screenshot, Repo), sonst etwa einmal im Jahr. Ablauf wie Weg B oben: neuen Schlüssel anlegen, mit `npx wrangler secret put BREVO_API_KEY` setzen, Testanmeldung, alten Schlüssel löschen. Für PR-Vorschauen gibt es einen eigenen Eintrag: `npx wrangler preview base-config secret put BREVO_API_KEY` (gilt für Vorschauen, die danach entstehen).

Der Schlüssel steht nie im Repo, in einer `.env`-Datei, in GitHub-Variablen oder in einer `VITE_`-Variable.

## Antwort 502 im Formular

Das Formular meldet einen Fehler, wenn Brevo die Anmeldung ablehnt oder nicht antwortet. Mögliche Gründe, in dieser Reihenfolge prüfen:

1. `/api/status` zeigt `auth_failed`: siehe oben.
2. `/api/status` zeigt `error`: Störung bei Brevo (https://status.brevo.com) oder Brevo antwortet zu langsam. Meist vorbei, bevor man reagiert.
3. `/api/status` zeigt `ok`, Anmeldungen scheitern trotzdem: Die Vorlage oder Liste stimmt nicht mehr (z. B. DOI-Vorlage ID 1 gelöscht, deaktiviert oder ohne Tag `optin`, Liste ID 3 gelöscht). Die Prüfung alle 6 Stunden testet nur den Schlüssel, nicht Vorlage und Liste. In Brevo nachsehen; neue IDs schickt ihr Claude für `wrangler.jsonc`.

Wer genauer hinsehen will: `npx wrangler tail sponsuno` zeigt live die Zeilen «waitlist: Brevo answered 401» oder «watchdog: Brevo auth_failed (401)». Darin stehen nie E-Mail-Adressen oder der Schlüssel.

Antwortet das Formular mit «not_configured» (E-Mail-Weg statt Formular), ist entweder der Schlüssel weg oder die Tagesgrenze von 140 Bestätigungs-E-Mails erreicht (siehe `emails/README.md`, «Schutz vor Missbrauch»). Die Tagesgrenze ändert die Statusseite nicht.

## Löschanfragen

Wer verlangt, von der Warteliste gelöscht zu werden (per E-Mail an `hello@sponsuno.ch` oder anders):

1. Zuständig: **[vom Team festzulegen: Name oder Rolle]**. Bis das entschieden ist, beantwortet die Person, die `hello@sponsuno.ch` betreut, die Anfrage.
2. In Brevo: **Contacts**, die Adresse suchen, Kontakt löschen (nicht nur abmelden, wenn die Person Löschung verlangt).
3. Der Person kurz bestätigen, dass die Daten gelöscht sind.
4. Die Website selbst speichert keine E-Mail-Adressen. Die Zähler gegen Missbrauch (nur als Prüfsumme) löscht sie am nächsten Tag von selbst; dort ist nichts zu tun.

Abmelden kann sich jede Person auch selbst über den Link im Fuss der Willkommens-E-Mail.
