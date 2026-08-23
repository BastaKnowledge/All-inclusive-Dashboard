import { useState, useEffect, useCallback } from 'react'
import Budget from './modules/Budget'
import { syncCollection, isOnline } from './lib/sync'
import './App.css'

export default function App() {
  const [status, setStatus] = useState('pruefe') // pruefe | online | offline | syncing
  const [offen, setOffen] = useState(0) // Anzahl nicht synchronisierter Eintraege
  const [zuletzt, setZuletzt] = useState(null)

  const abgleichen = useCallback(async () => {
    setStatus('syncing')
    const ergebnis = await syncCollection('expenses')

    if (ergebnis.ok) {
      setStatus('online')
      setZuletzt(new Date())
      // Neu laden, damit die Liste den frischen Stand zeigt.
      window.dispatchEvent(new Event('daten-aktualisiert'))
    } else {
      setStatus('offline')
    }
  }, [])

  // Beim Start einmal pruefen und abgleichen.
  useEffect(() => {
    isOnline().then((erreichbar) => {
      if (erreichbar) abgleichen()
      else setStatus('offline')
    })
  }, [abgleichen])

  // Sobald das Geraet wieder Verbindung hat: automatisch abgleichen.
  useEffect(() => {
    function beiVerbindung() {
      abgleichen()
    }
    window.addEventListener('online', beiVerbindung)
    return () => window.removeEventListener('online', beiVerbindung)
  }, [abgleichen])

  const statusText = {
    pruefe: 'prüfe Verbindung …',
    online: zuletzt
      ? `synchron · ${zuletzt.toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })}`
      : 'verbunden',
    offline: offen > 0 ? `offline · ${offen} wartet` : 'offline',
    syncing: 'gleiche ab …',
  }[status]

  return (
    <div className="app">
      <header className="kopf">
        <h1>Dashboard</h1>
        <button
          className={`status status-${status}`}
          onClick={abgleichen}
          disabled={status === 'syncing'}
          title="Jetzt abgleichen"
        >
          <span className="punkt" aria-hidden="true" />
          {statusText}
        </button>
      </header>

      <main>
        <Budget onChange={setOffen} />
      </main>

      <footer className="fuss">
        <p>
          Ausgaben werden sofort lokal gespeichert und abgeglichen, sobald der
          Server erreichbar ist.
        </p>
      </footer>
    </div>
  )
}
