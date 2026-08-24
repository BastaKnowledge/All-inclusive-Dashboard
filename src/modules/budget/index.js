/**
 * modules/budget/index.js — Budget
 * =================================
 *
 * Gleichzeitig die VORLAGE für weitere Module. Ein Modul liefert
 * eine oder mehrere Karten in das Raster. Gestaltung muss es nicht
 * erfinden — karte(), kpiReihe() und donut() aus core/ui.js bringen
 * das Aussehen mit.
 */

import { anlegen, loeschen, liste } from '../../core/db.js'
import {
  el, icon, karte, kpiReihe, donut,
  euro, euroKurz, datum, zahlAus,
} from '../../core/ui.js'

const SAMMLUNG = 'expenses'

/* Kategorie → Farbslot. Die Reihenfolge ist fest: Farbe folgt der
   Kategorie, nie ihrem Rang. Sonst wechselt die Farbe einer Kategorie,
   sobald sich die Beträge verschieben — und niemand erkennt mehr etwas. */
const KATEGORIEN = [
  { name: 'Lebensmittel', farbe: 'var(--reihe-1)' },
  { name: 'Wohnen', farbe: 'var(--reihe-2)' },
  { name: 'Transport', farbe: 'var(--reihe-3)' },
  { name: 'Freizeit', farbe: 'var(--reihe-4)' },
  { name: 'Hardware', farbe: 'var(--reihe-5)' },
  { name: 'Sonstiges', farbe: 'var(--reihe-6)' },
]

function farbeVon(kategorie) {
  return KATEGORIEN.find((k) => k.name === kategorie)?.farbe ?? 'var(--gedaempft)'
}

export default {
  id: 'budget',
  titel: 'Budget',
  icon: 'wallet',
  sammlung: SAMMLUNG,

  /**
   * Datenschema. Zwei Aufgaben: Dokumentation, und sync.js kann daraus
   * ableiten, welche Felder zum Server gehören. Dieselben Felder müssen
   * in PocketBase in der Sammlung 'expenses' angelegt werden.
   */
  felder: {
    betrag: { typ: 'number', pflicht: true },
    kategorie: { typ: 'text', pflicht: true },
    notiz: { typ: 'text' },
    datum: { typ: 'text', pflicht: true },
  },

  /**
   * @param {HTMLElement} raster  das Kartenraster
   * @param {object} api          { neuZeichnen }
   */
  render(raster, api) {
    const ausgaben = liste(SAMMLUNG, { sortiereNach: 'datum', absteigend: true })

    raster.append(
      uebersicht(ausgaben),
      aufteilung(ausgaben),
      erfassung(api),
      verlauf(ausgaben, api),
    )
  },
}

/* ==========================================================
   Karte 1 — Übersicht
   ========================================================== */

function uebersicht(ausgaben) {
  const jetzt = new Date()
  const imMonat = ausgaben.filter((a) => istImMonat(a.datum, jetzt))

  const summe = imMonatSumme(imMonat)
  const tagImMonat = jetzt.getDate()
  const proTag = tagImMonat > 0 ? summe / tagImMonat : 0

  const wochenSumme = ausgaben
    .filter((a) => tageHer(a.datum) < 7)
    .reduce((s, a) => s + a.betrag, 0)

  return karte(
    {
      titel: jetzt.toLocaleDateString('de-AT', { month: 'long', year: 'numeric' }),
      icon: 'wallet',
      variante: 'akzent',
      breite: 2,
    },
    [
      kpiReihe([
        { label: 'Monat', wert: euroKurz(summe) },
        { label: 'Ø / Tag', wert: euroKurz(proTag) },
        { label: '7 Tage', wert: euroKurz(wochenSumme) },
        { label: 'Anzahl', wert: imMonat.length },
      ]),
    ],
  )
}

/* ==========================================================
   Karte 2 — Aufteilung nach Kategorie
   ========================================================== */

function aufteilung(ausgaben) {
  const jetzt = new Date()
  const imMonat = ausgaben.filter((a) => istImMonat(a.datum, jetzt))

  const segmente = KATEGORIEN.map((k) => ({
    label: k.name,
    farbe: k.farbe,
    wert: imMonat
      .filter((a) => a.kategorie === k.name)
      .reduce((s, a) => s + a.betrag, 0),
  }))

  const summe = imMonatSumme(imMonat)

  return karte(
    { titel: 'Aufteilung', icon: 'chart', variante: 'neutral', breite: 2 },
    [donut(segmente, { mitte: euroKurz(summe), mitteLabel: 'gesamt' })],
  )
}

/* ==========================================================
   Karte 3 — Neue Ausgabe
   ========================================================== */

function erfassung(api) {
  const betragFeld = el('input', {
    type: 'text', inputmode: 'decimal', placeholder: '0,00',
    'aria-label': 'Betrag in Euro', required: 'required',
  })

  const kategorieFeld = el(
    'select',
    { 'aria-label': 'Kategorie' },
    KATEGORIEN.map((k) => el('option', { value: k.name, text: k.name })),
  )

  const notizFeld = el('input', {
    class: 'breit', type: 'text',
    placeholder: 'Notiz (optional)', 'aria-label': 'Notiz',
  })

  const fehler = el('p', { class: 'feld-fehler', role: 'alert' })

  function absenden(ereignis) {
    ereignis.preventDefault()
    const betrag = zahlAus(betragFeld.value)

    if (betrag === null) {
      fehler.textContent = 'Bitte einen Betrag eingeben, zum Beispiel 12,50'
      betragFeld.focus()
      return
    }
    if (betrag <= 0) {
      fehler.textContent = 'Der Betrag muss größer als null sein'
      betragFeld.focus()
      return
    }

    anlegen(SAMMLUNG, {
      betrag,
      kategorie: kategorieFeld.value,
      notiz: notizFeld.value.trim(),
      datum: new Date().toISOString(),
    })

    api.neuZeichnen()
  }

  return karte({ titel: 'Neue Ausgabe', icon: 'plus', variante: 'neutral' }, [
    el('form', { class: 'eingabe', onSubmit: absenden }, [
      betragFeld,
      kategorieFeld,
      notizFeld,
      el('button', { type: 'submit' }, [icon('plus', 15), 'Eintragen']),
      fehler,
    ]),
  ])
}

/* ==========================================================
   Karte 4 — Verlauf
   ========================================================== */

function verlauf(ausgaben, api) {
  const inhalt =
    ausgaben.length === 0
      ? el('p', {
          class: 'leer',
          text: 'Noch keine Ausgaben. Die erste kannst du links eintragen — das funktioniert auch ohne Verbindung.',
        })
      : el(
          'ul',
          { class: 'liste' },
          ausgaben.slice(0, 12).map((a) =>
            el('li', {}, [
              el('span', {
                class: 'zeilen-marke',
                style: `background:${farbeVon(a.kategorie)}`,
              }),
              el('div', { class: 'zeile-links' }, [
                el('span', { class: 'zeile-titel', text: a.notiz || a.kategorie }),
                el('span', {
                  class: 'zeile-unter',
                  text: a.notiz ? `${a.kategorie} · ${datum(a.datum)}` : datum(a.datum),
                }),
              ]),
              el('div', { class: 'zeile-rechts' }, [
                a._dirty &&
                  el('span', { class: 'wartet', title: 'Noch nicht synchronisiert' }),
                el('span', { class: 'betrag zahl', text: euro(a.betrag) }),
                el(
                  'button',
                  {
                    class: 'loeschen',
                    'aria-label': `${a.kategorie} über ${euro(a.betrag)} löschen`,
                    onClick: () => {
                      loeschen(SAMMLUNG, a.id)
                      api.neuZeichnen()
                    },
                  },
                  [icon('papierkorb', 15)],
                ),
              ]),
            ]),
          ),
        )

  return karte(
    { titel: 'Verlauf', icon: 'raster', variante: 'neutral', breite: 3 },
    [inhalt],
  )
}

/* ==========================================================
   Hilfsfunktionen
   ========================================================== */

function istImMonat(iso, bezug) {
  const d = new Date(iso)
  return d.getMonth() === bezug.getMonth() && d.getFullYear() === bezug.getFullYear()
}

function imMonatSumme(ausgaben) {
  return ausgaben.reduce((s, a) => s + a.betrag, 0)
}

function tageHer(iso) {
  return (Date.now() - new Date(iso).getTime()) / 86400000
}
