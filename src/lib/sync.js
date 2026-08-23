/**
 * Abgleich zwischen lokalem Speicher und PocketBase.
 *
 * Konfliktregel: Die neuere Aenderung gewinnt ("last write wins").
 * Fuer ein Ein-Personen-Dashboard reicht das voellig aus.
 */

import PocketBase from 'pocketbase'
import { readLocal, writeLocal } from './db'

// Adresse des eigenen Servers. Beim Entwickeln laeuft PocketBase lokal.
// Spaeter auf dem Raspberry Pi steht hier z.B. https://dashboard.dein-tailnet.ts.net
const SERVER_URL = import.meta.env.VITE_PB_URL || 'http://127.0.0.1:8090'

export const pb = new PocketBase(SERVER_URL)

/** Prueft, ob der Server gerade erreichbar ist. */
export async function isOnline() {
  if (!navigator.onLine) return false
  try {
    await pb.health.check({ requestKey: null })
    return true
  } catch {
    return false
  }
}

/**
 * Gleicht eine Sammlung ab. Zwei Richtungen:
 *   1. Push - lokale Aenderungen zum Server schicken
 *   2. Pull - Aenderungen vom Server holen
 *
 * Gibt zurueck, was passiert ist - damit die Oberflaeche es anzeigen kann.
 */
export async function syncCollection(collection) {
  if (!(await isOnline())) {
    return { ok: false, reason: 'offline' }
  }

  let pushed = 0
  let pulled = 0

  try {
    const local = readLocal(collection)

    // --- 1. Push: alles Ungesendete hoch ---
    for (const record of local) {
      if (!record._dirty) continue

      const { id, updated, _dirty, _deleted, ...fields } = record

      if (_deleted) {
        // Loeschung durchreichen. Ist der Datensatz dort schon weg,
        // ist das kein Fehler, sondern das gewuenschte Ergebnis.
        try {
          await pb.collection(collection).delete(id)
        } catch (err) {
          if (err.status !== 404) throw err
        }
      } else {
        // PocketBase kennt kein "anlegen oder aktualisieren" in einem Aufruf,
        // deshalb erst versuchen zu aendern, sonst neu anlegen.
        try {
          await pb.collection(collection).update(id, fields)
        } catch (err) {
          if (err.status === 404) {
            await pb.collection(collection).create({ id, ...fields })
          } else {
            throw err
          }
        }
      }
      pushed++
    }

    // --- 2. Pull: Serverstand holen ---
    const remote = await pb.collection(collection).getFullList({ requestKey: null })

    // Endgueltig geloeschte hier rauswerfen: Sie sind jetzt auch am Server weg.
    const merged = local.filter((r) => !(r._dirty && r._deleted))

    for (const remoteRecord of remote) {
      const index = merged.findIndex((r) => r.id === remoteRecord.id)
      const clean = { ...remoteRecord, _dirty: false }

      if (index === -1) {
        merged.push(clean)
        pulled++
      } else if (new Date(remoteRecord.updated) > new Date(merged[index].updated)) {
        // Serverversion ist neuer - sie gewinnt.
        merged[index] = clean
        pulled++
      } else {
        // Lokale Version war gerade hochgeladen - nur die Markierung loesen.
        merged[index] = { ...merged[index], _dirty: false }
      }
    }

    writeLocal(collection, merged)
    return { ok: true, pushed, pulled }
  } catch (err) {
    console.warn('Abgleich fehlgeschlagen:', err)
    return { ok: false, reason: err.message }
  }
}
