/**
 * events.js — Kleiner Nachrichtenverteiler
 * =========================================
 *
 * Problem, das das hier loest:
 * Wenn sync.js neue Daten vom Server holt, muss das Budget-Modul seine
 * Liste neu zeichnen. Aber sync.js soll das Budget-Modul NICHT kennen -
 * sonst muesste man sync.js bei jedem neuen Modul anfassen.
 *
 * Loesung: sync.js ruft nur
 *
 *     melden('daten:geaendert', { sammlung: 'expenses' })
 *
 * und wer sich dafuer interessiert, hat sich vorher mit
 *
 *     lauschen('daten:geaendert', (info) => ...)
 *
 * angemeldet. Die beiden Seiten kennen einander nie.
 *
 * Das Muster heisst Publish/Subscribe oder Event-Bus und begegnet dir
 * in fast jeder groesseren Anwendung wieder.
 */

// Schluessel = Ereignisname, Wert = Liste von Funktionen
const zuhoerer = new Map()

/**
 * Auf ein Ereignis horchen.
 *
 * @param {string} ereignis        z.B. 'daten:geaendert'
 * @param {Function} rueckruf      wird bei jedem Auftreten aufgerufen
 * @returns {Function}             aufrufen, um das Horchen zu beenden
 */
export function lauschen(ereignis, rueckruf) {
  if (!zuhoerer.has(ereignis)) {
    zuhoerer.set(ereignis, new Set())
  }
  zuhoerer.get(ereignis).add(rueckruf)

  // Abmeldefunktion zurueckgeben. Wichtig, damit sich nicht mit der Zeit
  // hunderte tote Zuhoerer ansammeln, wenn Module neu gezeichnet werden.
  return () => zuhoerer.get(ereignis)?.delete(rueckruf)
}

/**
 * Ein Ereignis melden. Alle Zuhoerer werden aufgerufen.
 *
 * @param {string} ereignis
 * @param {*} [info]  beliebige Zusatzdaten
 */
export function melden(ereignis, info) {
  const liste = zuhoerer.get(ereignis)
  if (!liste) return

  for (const rueckruf of liste) {
    try {
      rueckruf(info)
    } catch (fehler) {
      // Ein kaputter Zuhoerer darf die anderen nicht mitreissen.
      console.error(`Fehler im Zuhoerer fuer '${ereignis}'`, fehler)
    }
  }
}

/* ==========================================================
   Die Ereignisnamen an einer Stelle.
   Tippfehler in Zeichenketten sind sonst stundenlange Fehlersuche.
   ========================================================== */
export const EREIGNIS = {
  /** Daten haben sich geaendert. info: { sammlung } */
  DATEN_GEAENDERT: 'daten:geaendert',

  /** Verbindungsstatus hat gewechselt. info: { status } */
  STATUS_GEAENDERT: 'status:geaendert',
}
