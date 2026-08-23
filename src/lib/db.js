/**
 * Offline-first Datenspeicher.
 *
 * Grundidee: Die App arbeitet IMMER gegen den lokalen Speicher im Browser.
 * Das macht sie sofort schnell und unabhaengig von einer Verbindung.
 * Erst danach wird im Hintergrund mit PocketBase abgeglichen.
 *
 * Jeder Datensatz traegt zwei Zusatzfelder:
 *   updated  - Zeitstempel der letzten Aenderung (entscheidet Konflikte)
 *   _dirty   - true = noch nicht zum Server geschickt
 *   _deleted - true = geloescht, aber Loeschung noch nicht synchronisiert
 */

const PREFIX = 'dashboard:'

/** Liest eine Sammlung (z.B. "expenses") aus dem lokalen Speicher. */
export function readLocal(collection) {
  try {
    const raw = localStorage.getItem(PREFIX + collection)
    return raw ? JSON.parse(raw) : []
  } catch {
    // Kaputter oder gesperrter Speicher darf die App nicht abstuerzen lassen.
    return []
  }
}

/** Schreibt eine Sammlung zurueck in den lokalen Speicher. */
export function writeLocal(collection, records) {
  try {
    localStorage.setItem(PREFIX + collection, JSON.stringify(records))
  } catch (err) {
    console.warn('Konnte lokal nicht speichern:', err)
  }
}

/**
 * Erzeugt eine ID, die auch offline eindeutig ist.
 * PocketBase-IDs sind 15 Zeichen lang - wir halten uns an dasselbe Format,
 * damit ein offline angelegter Datensatz spaeter unveraendert uebernommen wird.
 */
export function newId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 15; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

/** Legt einen Datensatz an - sofort lokal, Synchronisation kommt spaeter. */
export function create(collection, data) {
  const records = readLocal(collection)
  const record = {
    ...data,
    id: newId(),
    updated: new Date().toISOString(),
    _dirty: true,
  }
  records.push(record)
  writeLocal(collection, records)
  return record
}

/** Aendert einen Datensatz. */
export function update(collection, id, changes) {
  const records = readLocal(collection)
  const index = records.findIndex((r) => r.id === id)
  if (index === -1) return null

  records[index] = {
    ...records[index],
    ...changes,
    updated: new Date().toISOString(),
    _dirty: true,
  }
  writeLocal(collection, records)
  return records[index]
}

/**
 * Loescht einen Datensatz.
 * Wichtig: Er wird nur MARKIERT, nicht sofort entfernt. Sonst wuesste der
 * Server nach dem naechsten Abgleich nicht, dass er ihn auch loeschen soll,
 * und wuerde ihn munter zurueckschicken.
 */
export function remove(collection, id) {
  const records = readLocal(collection)
  const index = records.findIndex((r) => r.id === id)
  if (index === -1) return

  records[index] = {
    ...records[index],
    updated: new Date().toISOString(),
    _dirty: true,
    _deleted: true,
  }
  writeLocal(collection, records)
}

/** Alle sichtbaren Datensaetze - geloeschte werden ausgeblendet. */
export function list(collection) {
  return readLocal(collection).filter((r) => !r._deleted)
}

/** Alle Datensaetze, die noch zum Server muessen. */
export function pending(collection) {
  return readLocal(collection).filter((r) => r._dirty)
}
