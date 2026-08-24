# Dashboard

Persönliches Dashboard mit Budget, später Aktien und Kalender. Läuft im Browser,
lässt sich am Handy installieren, und die Daten liegen auf einem eigenen Server
statt bei einem Anbieter.

**Reines HTML, CSS und JavaScript.** Kein npm, kein Build-Werkzeug, keine
Abhängigkeiten.

---

## Starten

```bash
cd "C:\Users\sebas\Documents\Dev\Dashboard"
python -m http.server 8000
```

Dann <http://localhost:8000> im Browser öffnen.

### Warum nicht einfach die Datei doppelklicken?

Weil die App **ES-Module** benutzt (`import` / `export`). Browser blockieren
Module bei `file://` aus Sicherheitsgründen — das ist dieselbe Regel, die auch
verhindert, dass eine heruntergeladene HTML-Datei deine anderen Dateien ausliest.

Der Server oben ist in Python schon eingebaut, du musst nichts installieren.
Später wird er ohnehin gebraucht: Auch der Service Worker für den Offline-Betrieb
läuft nur über `http://localhost` oder HTTPS.

Alternative in VS Code: Erweiterung **Live Server**, Rechtsklick auf `index.html`
→ *Open with Live Server*.

### Am Handy testen

```bash
python -m http.server 8000 --bind 0.0.0.0
```

Dann am Handy im selben WLAN `http://<IP-des-Rechners>:8000` öffnen. Die IP
findest du mit `ipconfig`.

---

## Aufbau

```
index.html               Einstieg, lädt src/app.js als Modul
src/
  app.js                 Module registrieren, Oberfläche aufbauen
  core/
    registry.js          Modul-System
    db.js                Lokaler Speicher
    events.js            Nachrichtenverteiler
    ui.js                DOM-Helfer und Formatierung
    sync.js              --> SEBASTIAN: Abgleich mit PocketBase
  modules/
    budget/index.js      Erstes Modul, Vorlage für die nächsten
  styles/
    base.css             Farben und Grundgerüst
    components.css       Bausteine
```

### Ein neues Modul anschließen

Zwei Handgriffe:

1. `src/modules/aktien/index.js` anlegen — `modules/budget/index.js` als Vorlage
2. In `src/app.js` zwei Zeilen ergänzen:

```js
import aktien from './modules/aktien/index.js'
registrieren(aktien)
```

Fertig. Navigation, Speicherung und Synchronisation greifen automatisch, weil das
Modul seine `sammlung` und `felder` selbst mitbringt.

---

## Arbeitsteilung

| Teil | Wer |
|---|---|
| Oberfläche, Module, Kern | Claude |
| **PocketBase und `src/core/sync.js`** | **Sebastian** |

`sync.js` ist derzeit eine Attrappe, die immer „offline" meldet. Die App
funktioniert dadurch vollständig — nur eben ohne Abgleich. Die Datei enthält
den Vertrag, die PocketBase-REST-Routen und die Schritte in der richtigen
Reihenfolge.

---

## Stand

- [x] Etappe 1 — Gerüst, Modul-System, Budget-Modul lokal
- [ ] Etappe 2 — PWA: installierbar und offline
- [ ] Etappe 3 — PocketBase und Synchronisation *(Sebastian)*
- [ ] Etappe 4 — Aktien-Modul als Belastungsprobe für das Modul-System
- [ ] Etappe 5 — Umzug auf den Raspberry Pi mit Tailscale

Der vollständige Plan liegt unter `~/.claude/plans/dynamic-gathering-lightning.md`.

---

## Zwei Dinge für später

**HTTPS ist Pflicht.** Service Worker laufen nur über HTTPS, einzige Ausnahme ist
`localhost`. Ein Raspberry Pi unter `http://192.168.1.50` kann die App **nicht**
installieren, und der Offline-Betrieb fiele weg. Tailscale löst das kostenlos.

**Sicherung.** SD-Karten in Raspberry Pis fallen aus. PocketBase legt alles in
`pb_data/` ab — regelmäßig wegkopieren, sonst ist die Budget-Historie beim ersten
Kartenausfall verloren.
