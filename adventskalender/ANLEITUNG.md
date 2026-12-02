# Adventskalender Quäntchen Glück e. V. – Anleitung

Stand: 02.12.2026, Europe/Berlin. Modul liegt unter `adventskalender/`. Die öffentliche Vorschau liegt unter `/adventskalender/` auf der Vorschau-Website, mit `noindex, nofollow`. `/` und `/a/` bleiben unverändert, von der Landingpage gibt es keinen Link hierher. Nichts auf der späteren Vereinsdomain, bis Thomas das ausdrücklich freigibt.

---

## 1. Basiskalender

### Einbinden

Den Ordner `adventskalender/` als `/adventskalender/` auf die Vorschau-Website legen. Auf einer eigenen Seite (nicht in der bestehenden LP):

```html
<link rel="stylesheet" href="/adventskalender/qg-adventskalender.css">
<div id="qg-adventskalender"></div>
<script src="/adventskalender/qg-adventskalender.js" defer></script>
```

CSS, JS, `inhalte.json` und `assets/` müssen relativ zueinander liegen. Kein Framework, kein CDN, kein Tracker. Die Vorschau bleibt auf noindex.

Lokal ansehen: Ordner über http ausliefern (nicht als file://), z. B. `python3 -m http.server` und dann `adventskalender.html`.

### Texte ändern

Alle Türchen stehen in `inhalte.json`. Pro Eintrag: `day` (1–24), `title`, `text`, `example` (true = gelbe Marke „Beispieltext“, wie die Platzhalter auf der Website). Nach dem Ändern Seite neu laden. `example` auf false setzen, sobald die echten Texte stehen.

### Funktion

- Ein Türchen öffnet sich am jeweiligen Dezembertag, Zeitzone Europe/Berlin, ohne Gegenleistung.
- Geöffnete Türchen merkt der Browser in localStorage (`qg-advent-opened-2026`). Kein Cookie, kein Cookie-Banner nötig, nur dieser technische Speicher.
- **Testmodus:** `?qgtest=1` – alle Türen lassen sich öffnen, ohne das Datum abzuwarten.
- Tastatur: Türchen sind Buttons, Dialoge mit Escape und Fokusfalle, sichtbarer Fokusrahmen.

### Datenschutz (Kalender)

localStorage speichert, welche Türchen dieses Gerät schon geöffnet hat, plus im Test die Wunsch-Entwürfe. Keine Weitergabe, kein Drittanbieter im Standardbetrieb. In der Datenschutzerklärung kurz erwähnen, sobald der Kalender öffentlich wird. Rechtscheck vor Live.

---

## 2. Wunsch-Glas

In der Vorschau-Demo ist das Glas eingeschaltet (`wishes.enabled` in `inhalte.json`). Zum Abschalten dort `false` setzen. Test auch mit `?qgwish=1`.

Formular: Wunsch (höchstens 200 Zeichen), Vorname und Instagram-Name freiwillig, Pflicht-Checkbox zur Veröffentlichung, unsichtbares Honeypot-Feld gegen Spam. Der Wunsch fällt als Kleeblatt ins Glas.

**Test / Mock:** Ohne Endpunkt landen die Wünsche nur in localStorage (`qg-advent-wishes`) auf diesem Gerät.

**Vorbereitung Server:** `examples/wishes-save.php`. Speicherung als JSON **außerhalb des Webroots**. Endpunkt in `wishes.endpoint` eintragen, erst wenn Schutz, Validierung und Löschfrist stehen. Nichts davon ist auf einem Vereins-Server live.

**Datenschutz:** Einwilligung zur Veröffentlichung ist Pflicht. Löschfrist festlegen (z. B. Ende der Aktion) und in der Datenschutzerklärung ergänzen. Widerruf ermöglichen. Rechtscheck vor Live.

---

## 3. Ziehung, Tannen-Anzeige, Instagram-Export

Die Tanne ist in der Vorschau-Demo eingeschaltet (`tree.enabled`). Zum Abschalten dort `false` setzen. Test auch mit `?qgtree=1`. An der Tanne hängen nur gezogene und freigegebene Wünsche, als dasselbe Kleeblatt-Icon wie die Türchen. Antippen zeigt den Wunsch.

**Ziehung:** `admin.html` (noindex), in der Vorschau unter `/adventskalender/admin.html`. Zählt das Glas, zieht zufällig, verlangt Freigabe vor dem Aufhängen. Der Zugangsschutz ist nur ein Platzhalter-Hinweis. Vor einem echten Einsatz: Passwort oder Token **serverseitig** prüfen, kein Passwort ins HTML oder ins Frontend schreiben.

**Instagram-Export:** In der Admin-Seite Bilder 1080×1350 und 1080×1920 als PNG erzeugen und herunterladen, plus Caption-Text zum Kopieren. Es wird nichts gepostet.

Im Bestand gab es kein fertiges Tannen-Motiv. Die Tanne ist deshalb eine einfache geometrische Form in den Vereinsfarben. Die Anhänger sind das Website-Kleeblatt.

---

## Herkunft von Farbe, Schrift und Icon

Nichts davon ist neu erfunden. Quellen:

| Element | Wert | Quelle |
| --- | --- | --- |
| Hellgrün Fläche | `#92CB0D` | Live- und lokale `assets/css/base.css`, Variable `--gruen-hell` (Version B) |
| Dunkelgrün UI / Knöpfe | `#074F37` | dieselbe Datei, `--gruen-dunkel`; gefüllter Knopf „Ich möchte helfen“ |
| Grün tief (Leiste, Fuß, Tanne) | `#043525` | `--gruen-tief` |
| Zartgrün offene Tür | `#EEF6DC` | `--gruen-zart` |
| Seitenfarbe Creme | `#FCFCF7` | `--creme` |
| Text | `#14231C` | `--text` |
| Fließtext zweiter Ton | `#3A4A42` | `--text-2` |
| Linie | `#D9E2CF` | `--linie` |
| Dancing-Script-Zeile, Akzent auf Hell | `#3F7A05` | Live `entwurf.css` `.hero-zeile` / `.akzent`; CD 17.11. „Akzenttext auf Hell“ |
| Text auf Dunkel | `#EAF4E0` | `site/landingpage/variante-b/style.css` `.dunkel` |
| Fußzeilen-Text | `#E9F2E2` | `base.css` `.fuss` |
| Platzhalter-Gelb | `#FFF0A6` (Schrift `#3B2F00`, Rand `#A27B00`) | `base.css` `.ph` / `.ph-block` |
| Logo-Dunkel / Logo-Hell | `#0A4A30` / `#90BE20` | Corporate Design 17.11., gemessen am Manuel-Logo 15.11. (Türen nutzen das Website-Hellgrün `#92CB0D`) |
| Fließtext | Poppins 400/600/700 | Version B, `assets/fonts/Poppins-*.woff2`, OFL |
| Akzent / Zeile „Kleine Chancen…“ | Dancing Script | Version B, `DancingScript-Regular.woff2`, OFL |
| Überschriften | Asap Logo (Variable) | Version B `base.css` `--font-head`, OFL |
| Eyebrow-Pille | Hellgrün, Dunkelgrün-Text, Großbuchstaben, Pillform | `entwurf.css` `.badge` („GEMEINSAM STATT EINSAM“) |
| Knöpfe | Gefüllt Dunkelgrün / Outline Dunkelgrün, Pillform, mind. 48 px hoch | `base.css` `.btn-dunkel` / `.btn-rand` („Ich möchte helfen“ / „Ich brauche Hilfe“) |
| Kleeblatt-Türchen, Glas, Tannen-Anhänger, Export | Exakt die Herz-Vierblatt-Form aus `site/landingpage/_build/generate.py` Funktion `klee()` (Zeilen 83–88), Datei `assets/img/kleeblatt.svg` | Auch in der lokalen LP als `.kreis-klee` / `.hero-klee`. In der aktuellen Live-HTML (Abruf 02.12.2026) ist dieses Inline-SVG nicht mehr eingebettet; die Wiese im Hero zeigt dieselbe Blattform. Kein neues Icon gezeichnet. |
| Logo im Kopf | Bildmarke (Kleeblatt-Q) + Wortmarke | Vorschau-Website `assets/img/quaentchen-glueck-logo-bildmarke.svg` und `…-wortmarke.svg` |
| Komplettlogo (Export, hinterlegt) | Manuel, Reinzeichnung 15.11.2026 | `logo/manuel-korrigiert-2026-11-15/QuaentchenGlueck_Logo_Manuel_korrigiert.svg` |
| Wiesen-Hintergrund der Demo | KI-Kleeblattwiese der LP | `site/landingpage/assets/img/ki/kleeblattwiese-breit-1280.webp` bzw. `kleeblattwiese-hoch-720.webp` |

Schriften liegen lokal unter `assets/fonts/` inkl. OFL-Dateien. Kein Font-Aufruf über fremde Server.

---

## Kurz: drei Sätze zum Aktivieren

1. Den Ordner als `/adventskalender/` auf die Vorschau-Website legen und das div plus CSS/JS wie oben einsetzen, noindex beibehalten, die bestehende Startseite nicht verlinken.
2. Texte in `inhalte.json` ersetzen und `example` auf false setzen, sobald die echten Texte stehen.
3. Wunsch-Glas und Tanne sind in der Demo an (Speicherung nur lokal als Mock); vor einem echten Betrieb Endpunkt, Einwilligungen, Datenschutzerklärung und Rechtscheck klären. Kalender testen mit `?qgtest=1`.
