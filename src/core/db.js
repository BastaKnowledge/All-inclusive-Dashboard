/**
 * db.js — Lokaler Datenspeicher
 * ==============================
 *
 * Die App schreibt IMMER zuerst hierher, nie direkt zum Server.
 * Das ist der Grund, warum sie ohne Verbindung voll funktioniert.
 *
 * Jeder Datensatz bekommt drei Zusatzfelder:
 *
 *   updated   Zeitstempel der letzten Aenderung.
 *             Entscheidet bei Konflikten, welche Version gewinnt.
 *
 *   _dirty    true = seit der letzten Synchronisation geaendert,
 *             muss also noch zum Server.
 *
 *   _deleted  true = geloescht, aber der Server weiss es noch nicht.
 *             Wir loeschen NICHT sofort aus dem Speicher - sonst wuesste
 *             der Server beim naechsten Abgleich nichts von der Loeschung
 *             und wuerde den Datensatz fröhlich zurueckschicken.
 *
 * Der Unterstrich vor _dirty und _deleted ist eine Konvention:
 * "Das ist internes Zeug, gehoert nicht zu den echten Daten."
 */

// Praefix, damit unsere Schluessel im localStorage nicht mit anderen
// Seiten kollidieren, die auf demselben Host laufen.
const PRAEFIX = 'dashboard:'

/* ==========================================================
   Die drei Funktionen, die sync.js benutzt
   (Schnittstelle - bitte nicht ohne Absprache aendern)
   ========================================================== */

/**
 * Liest ALLE Datensaetze einer Sammlung, inklusive geloeschter
 * und inklusive der Zusatzfelder.
 *
 * @param {string} sammlung  z.B. 'expenses'
 * @returns {Array<object>}  leeres Array, wenn nichts da ist
 */
export function lesen(sammlung) {
  try {
    const roh = localStorage.getItem(PRAEFIX + sammlung)
    return roh ? JSON.parse(roh) : []
  } catch (fehler) {
    // Kann passieren, wenn der Speicher voll, gesperrt (privater Modus)
    // oder der Inhalt beschaedigt ist. Die App darf deswegen nicht abstuerzen.
    console.warn(`db: konnte '${sammlung}' nicht lesen`, fehler)
    return []
  }
}

/**
 * Ersetzt den kompletten lokalen Stand einer Sammlung.
 * sync.js benutzt das, um nach dem Abgleich alles auf einmal zu schreiben.
 *
 * @param {string} sammlung
 * @param {Array<object>} datensaetze
 */
export function schreiben(sammlung, datensaetze) {
  try {
    localStorage.setItem(PRAEFIX + sammlung, JSON.stringify(datensaetze))
    return true
  } catch (fehler) {
    console.warn(`db: konnte '${sammlung}' nicht schreiben`, fehler)
    return false
  }
}

/**
 * Alle Datensaetze, die noch nicht zum Server geschickt wurden.
 * Das ist die Arbeitsliste fuer den Push in sync.js.
 *
 * @param {string} sammlung
 * @returns {Array<object>}
 */
export function offene(sammlung) {
  return lesen(sammlung).filter((d) => d._dirty === true)
}

/* ==========================================================
   Die Funktionen, die Module benutzen
   ========================================================== */

/**
 * Erzeugt eine ID, die auch ohne Server eindeutig ist.
 *
 * PocketBase-IDs sind 15 Zeichen aus Kleinbuchstaben und Ziffern.
 * Wir halten uns an dasselbe Format, damit ein offline angelegter
 * Datensatz spaeter unveraendert uebernommen werden kann - sonst
 * muessten wir IDs nachtraeglich umschreiben, und das wird haesslich.
 */
export function neueId() {
  const zeichen = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 15; i++) {
    id += zeichen[Math.floor(Math.random() * zeichen.length)]
  }
  return id
}

/**
 * Legt einen Datensatz an - sofort und lokal.
 *
 * @param {string} sammlung
 * @param {object} daten   die eigentlichen Felder, ohne id/updated
 * @returns {object}       der fertige Datensatz
 */
export function anlegen(sammlung, daten) {
  const alle = lesen(sammlung)

  const datensatz = {
    ...daten,
    id: neueId(),
    updated: new Date().toISOString(),
    _dirty: true,
  }

  alle.push(datensatz)
  schreiben(sammlung, alle)
  return datensatz
}

/**
 * Aendert einen bestehenden Datensatz.
 *
 * @param {string} sammlung
 * @param {string} id
 * @param {object} aenderungen  nur die Felder, die sich aendern
 * @returns {object|null}       null, wenn es die id nicht gibt
 */
export function aendern(sammlung, id, aenderungen) {
  const alle = lesen(sammlung)
  const position = alle.findIndex((d) => d.id === id)
  if (position === -1) return null

  alle[position] = {
    ...alle[position],
    ...aenderungen,
    updated: new Date().toISOString(),
    _dirty: true,
  }

  schreiben(sammlung, alle)
  return alle[position]
}

/**
 * Loescht einen Datensatz - genauer gesagt: markiert ihn als geloescht.
 * Endgueltig entfernt wird er erst, wenn der Server die Loeschung
 * bestaetigt hat (das passiert in sync.js).
 *
 * @param {string} sammlung
 * @param {string} id
 */
export function loeschen(sammlung, id) {
  const alle = lesen(sammlung)
  const position = alle.findIndex((d) => d.id === id)
  if (position === -1) return false

  alle[position] = {
    ...alle[position],
    updated: new Date().toISOString(),
    _dirty: true,
    _deleted: true,
  }

  schreiben(sammlung, alle)
  return true
}

/**
 * Alle sichtbaren Datensaetze einer Sammlung - das, was Module anzeigen.
 * Geloeschte werden ausgeblendet, auch wenn sie noch im Speicher liegen.
 *
 * @param {string} sammlung
 * @param {object} [optionen]
 * @param {string} [optionen.sortiereNach]  Feldname
 * @param {boolean} [optionen.absteigend]   Standard: false
 * @returns {Array<object>}
 */
export function liste(sammlung, optionen = {}) {
  const sichtbar = lesen(sammlung).filter((d) => !d._deleted)

  const { sortiereNach, absteigend = false } = optionen
  if (sortiereNach) {
    sichtbar.sort((a, b) => {
      const links = a[sortiereNach]
      const rechts = b[sortiereNach]
      if (links === rechts) return 0
      const kleiner = links < rechts ? -1 : 1
      return absteigend ? -kleiner : kleiner
    })
  }

  return sichtbar
}

/**
 * Wie viele Datensaetze warten noch auf die Synchronisation?
 * Wird in der Kopfzeile angezeigt ("offline · 3 warten").
 *
 * @param {string} sammlung
 * @returns {number}
 */
export function anzahlOffen(sammlung) {
  return offene(sammlung).length
}
