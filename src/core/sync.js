/**
 * sync.js — Abgleich mit dem eigenen Server
 * ==========================================
 *
 *   ####################################################
 *   #                                                  #
 *   #   DIESE DATEI GEHOERT SEBASTIAN.                 #
 *   #   Claude schreibt hier nichts hinein.            #
 *   #                                                  #
 *   ####################################################
 *
 * Aktuell eine Attrappe: Alle Funktionen melden "offline". Dadurch
 * laeuft die App vollstaendig, nur eben ohne Synchronisation.
 * Du ersetzt Stueck fuer Stueck, was hier steht.
 *
 * ==================================================================
 * DER VERTRAG
 * ==================================================================
 * Das Frontend ruft genau diese drei Funktionen auf. Solange sie
 * existieren und das Richtige zurueckgeben, funktioniert alles.
 * Wie du sie innen baust, ist deine Sache.
 *
 *   istErreichbar()        -> Promise<boolean>
 *   abgleichen(sammlung)   -> Promise<{ ok, gesendet, empfangen }>
 *   alleAbgleichen()       -> Promise<{ ok, gesendet, empfangen }>
 *
 * ==================================================================
 * WAS DIR ZUR VERFUEGUNG STEHT
 * ==================================================================
 * Aus db.js:
 *   lesen(sammlung)                  alle Datensaetze, mit _dirty/_deleted
 *   schreiben(sammlung, liste)       ersetzt den lokalen Stand
 *   offene(sammlung)                 nur die mit _dirty === true
 *
 * Aus registry.js:
 *   alleSammlungen()                 ['expenses', ...] - fuer alleAbgleichen()
 *   felderVon(sammlung)              das Schema, um interne Felder auszusortieren
 *
 * Aus events.js:
 *   melden(EREIGNIS.DATEN_GEAENDERT, { sammlung })
 *   ^ nach erfolgreichem Abgleich aufrufen, dann zeichnet sich die
 *     Oberflaeche von selbst neu. Du musst kein Modul kennen.
 *
 * ==================================================================
 * DIE POCKETBASE-ROUTEN, DIE DU BRAUCHST
 * ==================================================================
 * Basis: http://127.0.0.1:8090
 *
 *   GET    /api/health
 *          -> 200 wenn der Server lebt. Der einfachste Einstieg.
 *
 *   GET    /api/collections/{sammlung}/records?perPage=500
 *          -> { page, perPage, totalItems, items: [...] }
 *          Achtung: die Datensaetze stecken in .items, nicht direkt.
 *
 *   POST   /api/collections/{sammlung}/records
 *          Body: JSON der Felder. Antwort 200 mit dem angelegten Satz.
 *
 *   PATCH  /api/collections/{sammlung}/records/{id}
 *          Aendert. 404 wenn es die id dort nicht gibt.
 *
 *   DELETE /api/collections/{sammlung}/records/{id}
 *          204 bei Erfolg. 404 heisst "war schon weg" - fuer uns
 *          ebenfalls Erfolg, nicht Fehler.
 *
 * Alle mit JSON:
 *   headers: { 'Content-Type': 'application/json' }
 *   body:    JSON.stringify(objekt)
 *
 * ==================================================================
 * DEINE REIHENFOLGE (Etappe 3 im Plan)
 * ==================================================================
 *   1. async/await und fetch verstehen   <- frag Claude, er erklaert es
 *   2. PocketBase starten, Sammlung 'expenses' anlegen
 *   3. istErreichbar()  - ein fetch auf /api/health
 *   4. Pull   - holen und mit schreiben() ablegen
 *   5. Push   - offene() hochladen, danach _dirty entfernen
 *   6. Loeschen - _deleted behandeln, 404 als Erfolg werten
 *   7. Konflikte - neuere updated-Zeit gewinnt
 *
 * Jeder Schritt ist fuer sich lauffaehig. Nach Schritt 3 zeigt die
 * Kopfzeile schon "verbunden" - das erste sichtbare Erfolgserlebnis.
 */

// Adresse des Servers. Spaeter auf dem Raspberry Pi steht hier
// die Tailscale-Adresse, z.B. https://dashboard.dein-tailnet.ts.net
export const SERVER = 'http://127.0.0.1:8090'

/**
 * Laeuft der Server gerade?
 *
 * TODO Schritt 3: navigator.onLine pruefen (schnell, aber sagt nur,
 * ob ueberhaupt ein Netz da ist), dann GET auf SERVER + '/api/health'.
 * Bei Erfolg true, bei jedem Fehler false.
 *
 * Tipp: fetch wirft bei Netzwerkfehlern eine Ausnahme, aber NICHT bei
 * HTTP 404 oder 500. Dafuer gibt es antwort.ok.
 *
 * @returns {Promise<boolean>}
 */
export async function istErreichbar() {
  return false // Attrappe
}

/**
 * Gleicht eine Sammlung ab: erst hoch, dann runter.
 *
 * @param {string} sammlung
 * @returns {Promise<{ok: boolean, gesendet: number, empfangen: number, grund?: string}>}
 */
export async function abgleichen(sammlung) {
  // TODO Schritte 4-7
  return { ok: false, gesendet: 0, empfangen: 0, grund: 'noch nicht gebaut' }
}

/**
 * Gleicht alle Sammlungen ab, die von Modulen benutzt werden.
 *
 * TODO: alleSammlungen() aus registry.js holen und in einer Schleife
 * abgleichen() aufrufen. Wenn das steht, wird jedes neue Modul
 * automatisch mitsynchronisiert - ohne dass du hier etwas aenderst.
 *
 * @returns {Promise<{ok: boolean, gesendet: number, empfangen: number}>}
 */
export async function alleAbgleichen() {
  return { ok: false, gesendet: 0, empfangen: 0 }
}
