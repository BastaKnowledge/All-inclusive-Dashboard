/**
 * app.js — Einstiegspunkt
 * ========================
 *
 * Hier wird die App zusammengesteckt:
 *   1. Module registrieren
 *   2. Navigation bauen
 *   3. Das aktive Modul zeichnen
 *   4. Auf Verbindungswechsel reagieren
 *
 * ------------------------------------------------------------------
 * EIN NEUES MODUL ANSCHLIESSEN — zwei Zeilen:
 *
 *   import aktien from './modules/aktien/index.js'
 *   registrieren(aktien)
 *
 * Sonst nichts. Navigation, Speicherung und Synchronisation greifen
 * automatisch, weil das Modul seine sammlung und felder selbst
 * mitbringt.
 * ------------------------------------------------------------------
 */

import { registrieren, alleModule } from './core/registry.js'
import { lauschen, melden, EREIGNIS } from './core/events.js'
import { el, leeren, uhrzeit } from './core/ui.js'
import { anzahlOffen } from './core/db.js'
import { istErreichbar, alleAbgleichen } from './core/sync.js'

// --- Module ---
import budget from './modules/budget/index.js'

registrieren(budget)
// registrieren(aktien)     <- kommt in Etappe 4
// registrieren(kalender)   <- kommt spaeter

/* ==========================================================
   Zustand
   ========================================================== */

let aktivesModul = alleModule()[0]
let status = 'pruefe' // pruefe | verbunden | offline | gleichtAb
let letzterAbgleich = null

/* ==========================================================
   Oberflaeche
   ========================================================== */

const wurzel = document.getElementById('app')

function zeichnen() {
  leeren(wurzel)
  wurzel.append(kopfzeile(), navigation(), inhalt(), fusszeile())
}

function kopfzeile() {
  const beschriftung = {
    pruefe: 'prüfe Verbindung …',
    gleichtAb: 'gleiche ab …',
    verbunden: letzterAbgleich
      ? `synchron · ${uhrzeit(letzterAbgleich)}`
      : 'verbunden',
    offline: offeneGesamt() > 0
      ? `offline · ${offeneGesamt()} wartet`
      : 'offline',
  }[status]

  return el('header', { class: 'kopf' }, [
    el('h1', { text: 'Dashboard' }),
    el(
      'button',
      {
        class: `status status-${status}`,
        title: 'Jetzt abgleichen',
        onClick: abgleichAnstossen,
        ...(status === 'gleichtAb' ? { disabled: 'disabled' } : {}),
      },
      [el('span', { class: 'punkt', 'aria-hidden': 'true' }), beschriftung],
    ),
  ])
}

/** Navigation - wird erst ab zwei Modulen angezeigt. */
function navigation() {
  const module = alleModule()
  if (module.length < 2) return document.createComment('nur ein Modul')

  return el(
    'nav',
    { class: 'nav' },
    module.map((m) =>
      el('button', {
        class: m.id === aktivesModul.id ? 'nav-knopf aktiv' : 'nav-knopf',
        text: m.titel,
        onClick: () => {
          aktivesModul = m
          zeichnen()
        },
      }),
    ),
  )
}

function inhalt() {
  const behaelter = el('section', { class: 'modul' })

  // Das Modul bekommt seinen Bereich und einen kleinen Werkzeugkasten.
  aktivesModul.render(behaelter, {
    neuZeichnen: () => {
      aktivesModul.render(behaelter, { neuZeichnen: zeichnen })
      aktualisiereKopf()
    },
  })

  return behaelter
}

function fusszeile() {
  return el('footer', { class: 'fuss' }, [
    el('p', {
      text: 'Einträge werden sofort lokal gespeichert und abgeglichen, sobald der Server erreichbar ist.',
    }),
  ])
}

/** Nur die Kopfzeile neu bauen - spart das komplette Neuzeichnen. */
function aktualisiereKopf() {
  const alt = wurzel.querySelector('.kopf')
  if (alt) alt.replaceWith(kopfzeile())
}

/** Summe aller nicht synchronisierten Datensaetze ueber alle Module. */
function offeneGesamt() {
  return alleModule()
    .filter((m) => m.sammlung)
    .reduce((summe, m) => summe + anzahlOffen(m.sammlung), 0)
}

/* ==========================================================
   Synchronisation anstossen
   ========================================================== */

async function abgleichAnstossen() {
  status = 'gleichtAb'
  aktualisiereKopf()

  const ergebnis = await alleAbgleichen()

  if (ergebnis.ok) {
    status = 'verbunden'
    letzterAbgleich = new Date().toISOString()
    // Module neu zeichnen, falls neue Daten hereinkamen.
    melden(EREIGNIS.DATEN_GEAENDERT, { sammlung: null })
  } else {
    status = 'offline'
  }

  aktualisiereKopf()
}

/* ==========================================================
   Start
   ========================================================== */

// Wenn sync.js Daten aendert, zeichnen wir neu - ohne dass sync.js
// irgendein Modul kennen muss.
lauschen(EREIGNIS.DATEN_GEAENDERT, zeichnen)

// Sobald das Geraet wieder Netz hat, automatisch abgleichen.
window.addEventListener('online', abgleichAnstossen)
window.addEventListener('offline', () => {
  status = 'offline'
  aktualisiereKopf()
})

zeichnen()

// Erste Pruefung im Hintergrund, damit die App sofort da ist.
istErreichbar().then((erreichbar) => {
  if (erreichbar) {
    abgleichAnstossen()
  } else {
    status = 'offline'
    aktualisiereKopf()
  }
})
