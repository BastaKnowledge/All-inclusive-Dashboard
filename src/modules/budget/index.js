/**
 * modules/budget/index.js — Das Budget-Modul
 * ===========================================
 *
 * Gleichzeitig die VORLAGE fuer alle weiteren Module. Wer ein
 * Aktien- oder Kalender-Modul bauen will, kopiert diese Datei
 * und tauscht Felder und render() aus.
 *
 * Was ein Modul mitbringen muss, steht in core/registry.js.
 */

import { anlegen, loeschen, liste } from '../../core/db.js'
import { el, leeren, euro, zahlAus } from '../../core/ui.js'

const SAMMLUNG = 'expenses'

const KATEGORIEN = [
  'Lebensmittel',
  'Wohnen',
  'Transport',
  'Freizeit',
  'Hardware',
  'Sonstiges',
]

export default {
  id: 'budget',
  titel: 'Budget',
  sammlung: SAMMLUNG,

  /**
   * Das Datenschema. Zwei Aufgaben:
   *   - Dokumentation: hier steht, was ein Datensatz enthaelt
   *   - sync.js kann daraus ableiten, welche Felder zum Server gehoeren
   *     (alles andere, also _dirty und _deleted, bleibt lokal)
   *
   * Dieselben Felder muessen in PocketBase in der Sammlung 'expenses'
   * angelegt werden.
   */
  felder: {
    betrag: { typ: 'number', pflicht: true },
    kategorie: { typ: 'text', pflicht: true },
    notiz: { typ: 'text' },
    datum: { typ: 'text', pflicht: true }, // ISO-Zeitstempel
  },

  /**
   * Baut die Oberflaeche.
   *
   * @param {HTMLElement} container  leeres <section>, gehoert uns
   * @param {object} api
   * @param {Function} api.neuZeichnen  ruft render() erneut auf
   */
  render(container, api) {
    leeren(container)

    const ausgaben = liste(SAMMLUNG, { sortiereNach: 'datum', absteigend: true })

    container.append(
      kopfMitSumme(ausgaben),
      formular(api),
      ausgaben.length === 0 ? leerHinweis() : tabelle(ausgaben, api),
    )
  },
}

/* ==========================================================
   Bausteine der Oberflaeche
   ========================================================== */

/** Ueberschrift mit der Summe des laufenden Monats. */
function kopfMitSumme(ausgaben) {
  const jetzt = new Date()

  const summe = ausgaben
    .filter((a) => {
      const d = new Date(a.datum)
      return (
        d.getMonth() === jetzt.getMonth() &&
        d.getFullYear() === jetzt.getFullYear()
      )
    })
    .reduce((zwischensumme, a) => zwischensumme + a.betrag, 0)

  const monatsname = jetzt.toLocaleDateString('de-AT', { month: 'long' })

  return el('header', { class: 'modul-kopf' }, [
    el('h2', { text: 'Budget' }),
    el('div', { class: 'summe' }, [
      el('span', { class: 'summe-label', text: monatsname }),
      el('span', { class: 'summe-wert', text: euro(summe) }),
    ]),
  ])
}

/** Eingabeformular fuer eine neue Ausgabe. */
function formular(api) {
  const betragFeld = el('input', {
    type: 'text',
    inputmode: 'decimal',
    placeholder: 'Betrag',
    'aria-label': 'Betrag',
    required: 'required',
  })

  const kategorieFeld = el(
    'select',
    { 'aria-label': 'Kategorie' },
    KATEGORIEN.map((k) => el('option', { value: k, text: k })),
  )

  const notizFeld = el('input', {
    type: 'text',
    placeholder: 'Notiz (optional)',
    'aria-label': 'Notiz',
  })

  const fehler = el('p', { class: 'feld-fehler', role: 'alert' })

  function absenden(ereignis) {
    ereignis.preventDefault()

    const betrag = zahlAus(betragFeld.value)

    if (betrag === null) {
      fehler.textContent = 'Bitte einen Betrag eingeben, z. B. 12,50'
      betragFeld.focus()
      return
    }
    if (betrag === 0) {
      fehler.textContent = 'Ein Betrag von 0 ergibt keinen Eintrag'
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

  return el('form', { class: 'eingabe', onSubmit: absenden }, [
    betragFeld,
    kategorieFeld,
    notizFeld,
    el('button', { type: 'submit', text: 'Eintragen' }),
    fehler,
  ])
}

/** Die Liste der Ausgaben. */
function tabelle(ausgaben, api) {
  return el(
    'ul',
    { class: 'liste' },
    ausgaben.map((a) =>
      el('li', {}, [
        el('div', { class: 'zeile-links' }, [
          el('span', { class: 'kategorie', text: a.kategorie }),
          a.notiz && el('span', { class: 'notiz', text: a.notiz }),
          // Der Punkt zeigt: dieser Eintrag wartet noch auf den Server.
          a._dirty &&
            el('span', {
              class: 'wartet',
              text: '●',
              title: 'Noch nicht synchronisiert',
            }),
        ]),
        el('div', { class: 'zeile-rechts' }, [
          el('span', { class: 'betrag', text: euro(a.betrag) }),
          el('button', {
            class: 'loeschen',
            text: '×',
            'aria-label': `${a.kategorie} ${euro(a.betrag)} löschen`,
            onClick: () => {
              loeschen(SAMMLUNG, a.id)
              api.neuZeichnen()
            },
          }),
        ]),
      ]),
    ),
  )
}

/** Wird gezeigt, solange noch nichts eingetragen wurde. */
function leerHinweis() {
  return el('p', {
    class: 'leer',
    text: 'Noch keine Ausgaben. Trag oben die erste ein — das funktioniert auch ohne Verbindung.',
  })
}
