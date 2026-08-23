# Dashboard

Persönliches Dashboard als PWA. Läuft im Browser und lässt sich am Handy auf
dem Startbildschirm installieren. Daten liegen auf einem selbst betriebenen
PocketBase-Server (Ziel: Raspberry Pi im Heimnetz).

## Module

| Modul | Stand |
|---|---|
| Budget | in Arbeit — erstes Modul, dient als Vorlage für die anderen |
| Aktien / Portfolio | geplant, braucht Finnhub-API |
| Kalender | geplant, zuletzt — wiederkehrende Termine sind aufwendig |

## Stack

- **Vite + React** — Oberfläche
- **vite-plugin-pwa** — Manifest und Service Worker
- **PocketBase** — eigener Server: Datenbank, Auth, REST-API in einer Binärdatei
- Kein CSS-Framework. Farben als CSS-Variablen in `src/App.css`

## Architektur: offline-first

Das ist die wichtigste Eigenschaft des Projekts. **Die App schreibt immer
zuerst lokal** und gleicht danach ab. Sie muss ohne Serververbindung voll
benutzbar bleiben.

- `src/lib/db.js` — lokaler Speicher (localStorage). Jeder Datensatz hat
  `updated`, `_dirty`, `_deleted`
- `src/lib/sync.js` — Abgleich mit PocketBase, erst Push, dann Pull
- **Konfliktregel:** neuere `updated`-Zeit gewinnt (last write wins)
- **Löschen markiert nur** (`_deleted`), entfernt nicht sofort — sonst würde
  der Server den Datensatz beim nächsten Abgleich zurückschicken

Neue Module folgen demselben Muster: über `db.js` arbeiten, nie direkt gegen
PocketBase.

## Konventionen

- Code und Kommentare auf Deutsch, Kommentare erklären das **Warum**
- Bezeichner deutsch (`betrag`, `kategorie`, `laden`) — bewusst, das Projekt
  dient auch dem Lernen
- Kein `any`-artiges Durchreichen von Daten; Datensätze haben feste Felder
- Farben nur über die CSS-Variablen in `:root`, nie direkte Hex-Werte in
  Komponenten
- Helles und dunkles Design müssen beide funktionieren

## Befehle

```bash
npm run dev      # Entwicklungsserver, auch im WLAN erreichbar
npm run build    # Produktionsbuild nach dist/
npm run preview  # Build lokal testen
```

PocketBase separat starten (siehe README).

## Wichtig

- **HTTPS ist Pflicht** für Service Worker — Ausnahme nur `localhost`.
  Ein Raspberry Pi unter `http://192.168.x.x` kann die PWA **nicht**
  installieren. Lösung: Tailscale oder eigene Domain mit Zertifikat
- Vor größeren Änderungen committen — es gibt kein anderes Sicherheitsnetz
- Die Icons in `public/` sind Platzhalter und dürfen ersetzt werden
