# Dashboard

Persönliches Dashboard mit Budget, Aktien und Kalender. Läuft als PWA im
Browser und lässt sich am Handy installieren. Die Daten liegen auf einem
eigenen Server, nicht bei einem Anbieter.

---

## Schnellstart

### 1. Oberfläche starten

```bash
npm install
npm run dev
```

Vite gibt zwei Adressen aus: `localhost:5173` für diesen Rechner und eine
Adresse wie `192.168.x.x:5173` für andere Geräte im selben WLAN.

Die App funktioniert **schon jetzt ohne Server** — Ausgaben werden lokal im
Browser gespeichert. Der Statusknopf oben rechts zeigt dann „offline".

### 2. PocketBase einrichten (für Synchronisation)

PocketBase ist eine einzige Datei. Kein Docker, keine Installation.

1. Von <https://pocketbase.io/docs/> die Version für Windows laden
2. Entpacken, z.B. nach `C:\pocketbase\`
3. Starten:
   ```bash
   ./pocketbase serve
   ```
4. Im Browser <http://127.0.0.1:8090/_/> öffnen und ein Admin-Konto anlegen
5. Sammlung anlegen: **`expenses`** mit diesen Feldern:

   | Feld | Typ | Hinweis |
   |---|---|---|
   | `betrag` | Number | |
   | `kategorie` | Text | |
   | `notiz` | Text | darf leer sein |
   | `datum` | Text | ISO-Zeitstempel |

6. Unter *API Rules* der Sammlung die Regeln vorerst offen lassen
   (leeres Feld = für alle erlaubt). **Vor dem Umzug auf den Pi unbedingt
   auf angemeldete Benutzer einschränken.**

Danach `npm run dev` neu laden — der Status springt auf „synchron".

### Andere Serveradresse

Standard ist `http://127.0.0.1:8090`. Für einen anderen Server eine Datei
`.env.local` anlegen:

```
VITE_PB_URL=https://dashboard.dein-tailnet.ts.net
```

---

## Aufs Handy bringen

### Im WLAN testen

`npm run dev` starten und am Handy die `192.168.x.x:5173`-Adresse öffnen.
Zum Ausprobieren reicht das.

**Installieren lässt sich die App so allerdings nicht.** Browser erlauben
Service Worker — und damit Installation und Offline-Betrieb — nur über
HTTPS. Einzige Ausnahme ist `localhost`.

### Richtig installierbar machen

Zwei Wege, beide lösen das HTTPS-Problem:

**Tailscale** (empfohlen, kostenlos)
Privates Netz zwischen deinen Geräten. Keine Portfreigabe im Router, der Pi
bleibt vom Internet aus unsichtbar, und Tailscale stellt gültige
HTTPS-Zertifikate aus. Nebeneffekt: funktioniert auch unterwegs, nicht nur
zu Hause.

**Eigene Domain + Let's Encrypt** (ca. 10 €/Jahr)
`dashboard.deine-domain.at` auf die lokale IP zeigen lassen und das
Zertifikat per DNS-Prüfung holen. Schönere Adresse, etwas mehr Einrichtung.

Selbstsignierte Zertifikate funktionieren am Handy schlecht — nicht empfohlen.

---

## Umzug auf den Raspberry Pi

1. `npm run build` — erzeugt `dist/`
2. `dist/` auf den Pi kopieren und mit einem Webserver ausliefern
   (Caddy übernimmt HTTPS automatisch)
3. PocketBase auf dem Pi starten (ARM-Version laden)
4. `VITE_PB_URL` in `.env.local` auf die neue Adresse setzen, neu bauen

### Sicherung nicht vergessen

**SD-Karten in Raspberry Pis fallen aus — das ist der häufigste Defekt.**
Ohne Sicherung ist die gesamte Budget-Historie weg.

PocketBase legt alles in `pb_data/` ab. Regelmäßig wegkopieren, z.B. per
Cron-Job auf einen USB-Stick oder einen anderen Rechner:

```bash
tar czf backup-$(date +%F).tar.gz pb_data/
```

---

## Projektstruktur

```
src/
  lib/
    db.js       Lokaler Speicher — hier laeuft alles durch
    sync.js     Abgleich mit PocketBase
  modules/
    Budget.jsx  Erstes Modul, Vorlage fuer die naechsten
  App.jsx       Rahmen mit Statusanzeige
  App.css       Farben und Gestaltung
public/
  icon-*.png    Platzhalter-Icons, duerfen ersetzt werden
```

---

## Nächste Schritte

- [ ] PocketBase einrichten und Synchronisation testen
- [ ] Budget: Monatsübersicht und Auswertung nach Kategorie
- [ ] Anmeldung, damit die Daten nicht offen im Netz liegen
- [ ] Aktien-Modul — Finnhub bietet 60 Anfragen/Minute gratis.
      *Alpha Vantage nicht verwenden: nur noch ca. 25 Anfragen pro Tag*
- [ ] Kalender-Modul (zuletzt — wiederkehrende Termine sind aufwendig)
- [ ] Umzug auf den Raspberry Pi mit Tailscale
