/**
 * app.js — Einstiegspunkt
 * ========================
 *
 * Steckt die App zusammen: Module registrieren, Seitenleiste bauen,
 * Kartenraster füllen, auf Verbindungswechsel reagieren.
 *
 * ------------------------------------------------------------------
 * EIN NEUES MODUL ANSCHLIESSEN — zwei Zeilen:
 *
 *   import aktien from './modules/aktien/index.js'
 *   registrieren(aktien)
 *
 * Navigation, Speicherung und Synchronisation greifen danach von
 * selbst, weil das Modul seine sammlung und felder mitbringt.
 * ------------------------------------------------------------------
 */

import { registrieren, alleModule } from './core/registry.js'
import { lauschen, melden, EREIGNIS } from './core/events.js'
import { el, icon, leeren, uhrzeit } from './core/ui.js'
import { anzahlOffen } from './core/db.js'
import { istErreichbar, alleAbgleichen } from './core/sync.js'

// --- Module ---
import budget from './modules/budget/index.js'

registrieren(budget)
// registrieren(aktien)     <- Etappe 4
// registrieren(kalender)   <- später

/* ==========================================================
   Zustand
   ========================================================== */

let aktivesModul = alleModule()[0]
let status = 'pruefe' // pruefe | verbunden | offline | gleichtab
let letzterAbgleich = null
let schubladeOffen = false

const wurzel = document.getElementById('app')

/* ==========================================================
   Aufbau
   ========================================================== */

function zeichnen() {
  leeren(wurzel)

  const schale = el('div', { class: 'schale', dataset: { schublade: schubladeOffen ? 'offen' : 'zu' } }, [
    seitenleiste(),
    el('button', {
      class: 'abdeckung',
      'aria-label': 'Menü schließen',
      tabindex: schubladeOffen ? '0' : '-1',
      onClick: () => schubladeSetzen(false),
    }),
    el('div', { class: 'haupt' }, [kopfleiste(), raster()]),
  ])

  wurzel.append(schale)
}

function seitenleiste() {
  const module = alleModule()

  return el('aside', { class: 'seitenleiste', 'aria-label': 'Module' }, [
    el('div', { class: 'leiste-marke' }, [
      icon('raster', 18),
      el('h1', { text: 'Dashboard' }),
    ]),

    el(
      'nav',
      { class: 'leiste-nav' },
      module.map((m) =>
        el(
          'button',
          {
            class: 'nav-knopf',
            'aria-current': m.id === aktivesModul.id ? 'page' : null,
            onClick: () => {
              aktivesModul = m
              schubladeOffen = false
              zeichnen()
            },
          },
          [icon(m.icon ?? 'raster', 16), m.titel],
        ),
      ),
    ),

    el('div', { class: 'leiste-fuss' }, [
      el('p', { text: 'Daten liegen lokal und werden abgeglichen, sobald der eigene Server erreichbar ist.' }),
    ]),
  ])
}

function kopfleiste() {
  const beschriftung = {
    pruefe: 'prüfe …',
    gleichtab: 'gleiche ab …',
    verbunden: letzterAbgleich ? `synchron · ${uhrzeit(letzterAbgleich)}` : 'verbunden',
    offline: offeneGesamt() > 0
      ? `offline · ${offeneGesamt()} ${offeneGesamt() === 1 ? 'wartet' : 'warten'}`
      : 'offline',
  }[status]

  const statusIcon = {
    pruefe: 'aktualisieren',
    gleichtab: 'aktualisieren',
    verbunden: 'wolke',
    offline: 'wolkeAus',
  }[status]

  return el('header', { class: 'kopfleiste' }, [
    el(
      'button',
      {
        class: 'schublade-knopf',
        'aria-label': schubladeOffen ? 'Menü schließen' : 'Menü öffnen',
        'aria-expanded': String(schubladeOffen),
        onClick: () => schubladeSetzen(!schubladeOffen),
      },
      [icon(schubladeOffen ? 'schliessen' : 'menue', 18)],
    ),

    el('h2', { text: aktivesModul.titel }),

    el(
      'button',
      {
        class: `status status--${status}`,
        title: 'Jetzt abgleichen',
        disabled: status === 'gleichtab' ? 'disabled' : null,
        onClick: abgleichAnstossen,
      },
      [icon(statusIcon, 14), el('span', { class: 'status-text', text: beschriftung })],
    ),
  ])
}

function raster() {
  const gitter = el('main', { class: 'raster' })

  aktivesModul.render(gitter, {
    neuZeichnen: () => {
      leeren(gitter)
      aktivesModul.render(gitter, { neuZeichnen: zeichnen })
      kopfAktualisieren()
    },
  })

  return gitter
}

/* ==========================================================
   Teilaktualisierungen — sparen das komplette Neuzeichnen
   ========================================================== */

function kopfAktualisieren() {
  wurzel.querySelector('.kopfleiste')?.replaceWith(kopfleiste())
}

function schubladeSetzen(offen) {
  schubladeOffen = offen
  const schale = wurzel.querySelector('.schale')
  if (schale) schale.dataset.schublade = offen ? 'offen' : 'zu'
  kopfAktualisieren()
}

function offeneGesamt() {
  return alleModule()
    .filter((m) => m.sammlung)
    .reduce((summe, m) => summe + anzahlOffen(m.sammlung), 0)
}

/* ==========================================================
   Synchronisation
   ========================================================== */

async function abgleichAnstossen() {
  status = 'gleichtab'
  kopfAktualisieren()

  const ergebnis = await alleAbgleichen()

  if (ergebnis.ok) {
    status = 'verbunden'
    letzterAbgleich = new Date().toISOString()
    melden(EREIGNIS.DATEN_GEAENDERT, { sammlung: null })
  } else {
    status = 'offline'
  }

  kopfAktualisieren()
}

/* ==========================================================
   Start
   ========================================================== */

lauschen(EREIGNIS.DATEN_GEAENDERT, zeichnen)

window.addEventListener('online', abgleichAnstossen)
window.addEventListener('offline', () => {
  status = 'offline'
  kopfAktualisieren()
})

// Escape schließt die Schublade — Tastaturbedienung muss funktionieren.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && schubladeOffen) schubladeSetzen(false)
})

zeichnen()

istErreichbar().then((erreichbar) => {
  if (erreichbar) {
    abgleichAnstossen()
  } else {
    status = 'offline'
    kopfAktualisieren()
  }
})
