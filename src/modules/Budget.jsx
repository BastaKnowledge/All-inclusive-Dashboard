import { useState, useEffect } from 'react'
import { list, create, remove, pending } from '../lib/db'

const KATEGORIEN = [
  'Lebensmittel',
  'Wohnen',
  'Transport',
  'Freizeit',
  'Hardware',
  'Sonstiges',
]

/** Formatiert eine Zahl als Euro-Betrag. */
function euro(betrag) {
  return new Intl.NumberFormat('de-AT', {
    style: 'currency',
    currency: 'EUR',
  }).format(betrag)
}

export default function Budget({ onChange }) {
  const [ausgaben, setAusgaben] = useState([])
  const [betrag, setBetrag] = useState('')
  const [kategorie, setKategorie] = useState(KATEGORIEN[0])
  const [notiz, setNotiz] = useState('')

  // Beim ersten Anzeigen die lokalen Daten laden.
  useEffect(() => {
    laden()
  }, [])

  function laden() {
    const daten = list('expenses')
    // Neueste zuerst.
    daten.sort((a, b) => new Date(b.datum) - new Date(a.datum))
    setAusgaben(daten)
    onChange?.(pending('expenses').length)
  }

  function hinzufuegen(event) {
    event.preventDefault()

    const wert = parseFloat(betrag.replace(',', '.'))
    if (!Number.isFinite(wert) || wert === 0) return

    create('expenses', {
      betrag: wert,
      kategorie,
      notiz: notiz.trim(),
      datum: new Date().toISOString(),
    })

    setBetrag('')
    setNotiz('')
    laden()
  }

  function loeschen(id) {
    remove('expenses', id)
    laden()
  }

  // Summe des laufenden Monats.
  const jetzt = new Date()
  const monatsSumme = ausgaben
    .filter((a) => {
      const d = new Date(a.datum)
      return d.getMonth() === jetzt.getMonth() && d.getFullYear() === jetzt.getFullYear()
    })
    .reduce((summe, a) => summe + a.betrag, 0)

  return (
    <section className="modul">
      <header className="modul-kopf">
        <h2>Budget</h2>
        <div className="summe">
          <span className="summe-label">Diesen Monat</span>
          <span className="summe-wert">{euro(monatsSumme)}</span>
        </div>
      </header>

      <form onSubmit={hinzufuegen} className="eingabe">
        <input
          type="text"
          inputMode="decimal"
          placeholder="Betrag"
          value={betrag}
          onChange={(e) => setBetrag(e.target.value)}
          aria-label="Betrag"
          required
        />
        <select
          value={kategorie}
          onChange={(e) => setKategorie(e.target.value)}
          aria-label="Kategorie"
        >
          {KATEGORIEN.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Notiz (optional)"
          value={notiz}
          onChange={(e) => setNotiz(e.target.value)}
          aria-label="Notiz"
        />
        <button type="submit">Eintragen</button>
      </form>

      {ausgaben.length === 0 ? (
        <p className="leer">
          Noch keine Ausgaben. Trag oben die erste ein — das geht auch ohne
          Verbindung.
        </p>
      ) : (
        <ul className="liste">
          {ausgaben.map((a) => (
            <li key={a.id}>
              <div className="zeile-haupt">
                <span className="kategorie">{a.kategorie}</span>
                {a.notiz && <span className="notiz">{a.notiz}</span>}
                {a._dirty && (
                  <span className="wartet" title="Noch nicht synchronisiert">
                    ●
                  </span>
                )}
              </div>
              <div className="zeile-rechts">
                <span className="betrag">{euro(a.betrag)}</span>
                <button
                  onClick={() => loeschen(a.id)}
                  className="loeschen"
                  aria-label="Ausgabe löschen"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
