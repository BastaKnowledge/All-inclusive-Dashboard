/**
 * registry.js — Das Modul-System
 * ===============================
 *
 * Hier haengen alle Module drin. Ein Modul ist ein Ordner unter
 * src/modules/ mit einer index.js, die ein Modul-Objekt exportiert.
 *
 * Ein neues Modul anzuschliessen kostet genau zwei Handgriffe:
 *   1. Ordner mit index.js anlegen
 *   2. In src/app.js importieren und registrieren()
 *
 * Sonst nichts. Kein Eintrag in einer Konfigurationsdatei, keine
 * Aenderung im Kern, keine Anpassung in sync.js.
 *
 * ------------------------------------------------------------------
 * Wie ein Modul aussehen muss:
 *
 *   export default {
 *     id:       'budget',        // eindeutig, klein, ohne Leerzeichen
 *     titel:    'Budget',        // was der Benutzer sieht
 *     sammlung: 'expenses',      // Name der Sammlung in PocketBase
 *
 *     felder: {                  // Datenschema
 *       betrag: { typ: 'number', pflicht: true },
 *       notiz:  { typ: 'text' },
 *     },
 *
 *     render(container, api) {   // baut die Oberflaeche
 *       // container = ein leeres <section>, gehoert dir
 *       // api       = { neuZeichnen, aufDatenAenderung }
 *     },
 *   }
 * ------------------------------------------------------------------
 *
 * Warum deklariert das Modul seine 'sammlung' und 'felder' selbst?
 * Damit sync.js generisch bleiben kann. Es fragt die Registry
 * "welche Sammlungen gibt es?" und gleicht sie alle ab, ohne ein
 * einziges Modul zu kennen. Ein neues Modul wird dadurch
 * automatisch mitsynchronisiert.
 */

// Interne Liste. Nicht direkt exportiert, damit niemand versehentlich
// daran herumschraubt - Zugriff nur ueber die Funktionen unten.
const module = []

/**
 * Meldet ein Modul an.
 *
 * @param {object} modul  siehe Beschreibung oben
 * @returns {object}      dasselbe Modul, damit man verketten kann
 */
export function registrieren(modul) {
  // Lieber jetzt laut scheitern als spaeter still danebenliegen.
  if (!modul.id) {
    throw new Error('Modul ohne id kann nicht registriert werden')
  }
  if (!modul.titel) {
    throw new Error(`Modul '${modul.id}' hat keinen titel`)
  }
  if (typeof modul.render !== 'function') {
    throw new Error(`Modul '${modul.id}' hat keine render()-Funktion`)
  }
  if (module.some((m) => m.id === modul.id)) {
    throw new Error(`Modul '${modul.id}' ist schon registriert`)
  }

  module.push(modul)
  return modul
}

/**
 * Alle registrierten Module, in der Reihenfolge der Registrierung.
 * Die Navigation baut sich daraus auf.
 *
 * @returns {Array<object>}
 */
export function alleModule() {
  // Kopie zurueckgeben, damit aufrufender Code die Liste nicht
  // versehentlich veraendert.
  return [...module]
}

/**
 * Ein einzelnes Modul anhand seiner id.
 *
 * @param {string} id
 * @returns {object|undefined}
 */
export function modulMit(id) {
  return module.find((m) => m.id === id)
}

/**
 * Alle Sammlungsnamen, die von Modulen benutzt werden.
 *
 * ---> DAS IST DIE FUNKTION FUER sync.js <---
 *
 * alleAbgleichen() in sync.js kann damit ueber alle Sammlungen laufen,
 * ohne zu wissen, welche Module es gibt:
 *
 *   for (const sammlung of alleSammlungen()) {
 *     await abgleichen(sammlung)
 *   }
 *
 * @returns {Array<string>}  ohne Duplikate
 */
export function alleSammlungen() {
  const namen = module
    .map((m) => m.sammlung)
    .filter(Boolean) // Module ohne eigene Daten ueberspringen

  return [...new Set(namen)]
}

/**
 * Das Feldschema einer Sammlung.
 * Nuetzlich, um beim Senden nur echte Datenfelder mitzuschicken
 * und die internen (_dirty, _deleted) wegzulassen.
 *
 * @param {string} sammlung
 * @returns {object}  leeres Objekt, wenn unbekannt
 */
export function felderVon(sammlung) {
  const modul = module.find((m) => m.sammlung === sammlung)
  return modul?.felder ?? {}
}
