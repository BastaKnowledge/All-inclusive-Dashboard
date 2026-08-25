# Dashboard

Persönliches Dashboard als installierbare Web-App. Budget zuerst, danach Aktien
und Kalender. Daten auf einem eigenen PocketBase-Server (Ziel: Raspberry Pi).

Plan: `~/.claude/plans/dynamic-gathering-lightning.md`

## Harte Regeln

- **Kein npm, kein Build-Werkzeug, keine Abhängigkeiten.** Reines HTML/CSS/JS mit
  ES-Modulen. Ein früherer React-Anlauf wurde bewusst verworfen — er liegt auf dem
  Zweig `archiv/react-versuch`. Nicht zurückholen ohne Absprache.
- **`src/core/sync.js` gehört Sebastian.** Claude schreibt dort nichts hinein,
  auch nicht „nur schnell". Bei Fragen dazu: erklären, Routen nennen, Code prüfen —
  nicht lösen.
- Start immer über einen lokalen Server (`python -m http.server 8000`), nie über
  `file://` — ES-Module werden dort blockiert.

## Arbeitsteilung

| Teil | Wer |
|---|---|
| Oberfläche, Module, `core/` außer sync.js | Claude |
| PocketBase, `core/sync.js` | Sebastian |

Sebastian kann solides Vanilla-JS (DOM, Template-Strings, Logik). Neu für ihn:
Module, `async`/`await`, `fetch`, Backends. Das Projekt dient ausdrücklich auch
dem Lernen — im Zweifel erklären statt vorwegnehmen.

## Architektur

**Offline-first.** Alles läuft über `core/db.js`, nie direkt gegen den Server.
Jeder Datensatz trägt `updated`, `_dirty`, `_deleted`.

- Konflikt: neuere `updated`-Zeit gewinnt
- Löschen **markiert nur** (`_deleted`) — sonst schickt der Server den Datensatz
  beim nächsten Abgleich zurück
- Endgültig entfernt wird erst nach bestätigter Server-Löschung

**Modul-System.** Ein Modul = ein Ordner unter `src/modules/` mit `index.js`, das
`{ id, titel, sammlung, felder, render() }` exportiert. Anschließen = Ordner
anlegen + zwei Zeilen in `app.js`.

Weil jedes Modul `sammlung` und `felder` selbst deklariert, bleibt `sync.js`
generisch: `alleSammlungen()` aus `registry.js` liefert alles, was abzugleichen
ist. Neue Module werden dadurch automatisch mitsynchronisiert. **Diese
Eigenschaft nicht kaputtmachen** — kein Modulwissen in `core/`.

**Entkopplung.** Module kennen einander nicht. Kommunikation über `core/events.js`
(`melden` / `lauschen`).

## Gestaltung

Welt: **Metro-Dashboard**, nach einer vom Nutzer vorgegebenen Referenzvorlage.
Dichtes Kartenraster auf grauem Grund, farbige Kartenköpfe mit Icon und
Versalien-Titel, KPI-Reihen mit dünnen Trennlinien, Donut mit Legende.
Scharfe Kanten (`--radius: 2px`). Seitenleiste links, unter 1024px als Schublade.

**Bausteine in `core/ui.js` — Module bauen nur damit, nie mit eigenem CSS:**

```js
karte({ titel, icon, variante: 'akzent'|'neutral', breite: 1-4 }, kinder)
kpiReihe([{ label, wert, ton? }])
donut(segmente, { mitte, mitteLabel })
icon(name, groesse)   // gezeichnete SVG-Pfade, KEINE Emoji
el(tag, eigenschaften, kinder)
```

Ein neues Modul, das diese vier benutzt, sieht automatisch aus wie der Rest.
Das ist beabsichtigt — kommt neues CSS in ein Modul, ist etwas falsch gelaufen.

**Feste Regeln der Gestaltung:**

- Farben **nur** über die Variablen in `base.css`. Nie ein Hex-Wert in
  `components.css` oder in einem Modul
- Kartenköpfe sind bewusst tiefer als in der Vorlage: dort weißer Text auf
  hellem Cyan mit 2,62:1, hier 5,57:1. **Nicht aufhellen**
- Die sechs Reihenfarben sind mit dem `dataviz`-Validator geprüft (hell und
  dunkel, Farbfehlsichtigkeit, Kontrast). Beim Ändern erneut prüfen
- Donut nur für Teil-zum-Ganzen, **höchstens 6 Segmente**, Legende mit
  Zahlenwerten ist Pflicht — drei Reihenfarben liegen auf Weiß unter 3:1,
  die Beschriftung ist das Relief dafür
- Farbe folgt der **Kategorie**, nie ihrem Rang. Sonst wechselt die Farbe,
  sobald sich Beträge verschieben
- Hell und dunkel sind beide gebaut, nicht automatisch umgedreht
- Icons sind gezeichnete SVG in `core/ui.js` unter `PFADE`. Emoji sind verboten

**Stolperstein, schon einmal passiert:** Media Queries müssen **nach** der
Basisregel stehen. Bei gleicher Spezifität gewinnt die spätere Regel — sonst
überschreibt die Basisregel die Media Query stillschweigend.

## Schnittstelle db.js ↔ sync.js

Vertraglich festgelegt, nicht einseitig ändern:

```js
// db.js stellt bereit
lesen(sammlung)                  // alle, inkl. _dirty/_deleted
schreiben(sammlung, datensaetze) // ersetzt lokalen Stand
offene(sammlung)                 // nur _dirty === true

// sync.js muss liefern
async istErreichbar()            // → boolean
async abgleichen(sammlung)       // → { ok, gesendet, empfangen }
async alleAbgleichen()           // über alleSammlungen()
```

## Konventionen

- **Code und Kommentare auf Deutsch.** Bezeichner ebenfalls (`betrag`, `laden`,
  `neuZeichnen`) — bewusst, das Projekt dient dem Lernen
- Kommentare erklären das **Warum**, nicht das Was
- Kein `innerHTML` mit Benutzerdaten — `el()` aus `core/ui.js` benutzen (XSS)
- Farben nur über die CSS-Variablen in `base.css`, nie Hex-Werte in Komponenten
- Helles und dunkles Design müssen beide funktionieren
- Sichtbarer Tastaturfokus bleibt erhalten

## Prüfen

Kein Test-Framework. Nach Änderungen am Kern:

```bash
# Syntax aller Module
for f in $(find src -name "*.js"); do cp "$f" /tmp/t.mjs && node --check /tmp/t.mjs || echo "FEHLER $f"; done
```

Funktional: Server starten, Ausgabe eintragen, Seite neu laden (Eintrag noch da),
löschen, Monatssumme prüfen.
