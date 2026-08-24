/**
 * ui.js — Kleine Helfer fuer die Oberflaeche
 * ===========================================
 *
 * In deinen bisherigen Projekten hast du das so gemacht:
 *
 *   element.innerHTML = '<div class="x">' + wert + '</div>'
 *
 * Das funktioniert, hat aber zwei Nachteile: Der Browser muss die
 * Zeichenkette jedes Mal neu zu HTML zerlegen, und wenn 'wert' vom
 * Benutzer kommt und zufaellig <script> enthaelt, wird es ausgefuehrt.
 * Das nennt sich XSS und ist eine der haeufigsten Web-Luecken -
 * duerfte dich als angehenden Cybersecurity-Menschen interessieren.
 *
 * el() baut Elemente stattdessen als echte Objekte auf. Text bleibt
 * dabei immer Text.
 */

/**
 * Erzeugt ein DOM-Element.
 *
 * @param {string} tag                 'div', 'button', 'li', ...
 * @param {object} [eigenschaften]     class, text, onClick, dataset, ...
 * @param {Array} [kinder]             weitere Elemente oder Zeichenketten
 * @returns {HTMLElement}
 *
 * Beispiel:
 *   el('button', { class: 'loeschen', onClick: () => weg(id) }, ['×'])
 */
export function el(tag, eigenschaften = {}, kinder = []) {
  const element = document.createElement(tag)

  for (const [schluessel, wert] of Object.entries(eigenschaften)) {
    if (wert === null || wert === undefined) continue

    if (schluessel === 'class') {
      element.className = wert
    } else if (schluessel === 'text') {
      // textContent statt innerHTML: HTML im Wert wird NICHT ausgefuehrt
      element.textContent = wert
    } else if (schluessel === 'dataset') {
      Object.assign(element.dataset, wert)
    } else if (schluessel.startsWith('on') && typeof wert === 'function') {
      // onClick -> click, onSubmit -> submit
      element.addEventListener(schluessel.slice(2).toLowerCase(), wert)
    } else {
      element.setAttribute(schluessel, wert)
    }
  }

  for (const kind of kinder) {
    if (kind === null || kind === undefined || kind === false) continue
    element.append(kind instanceof Node ? kind : document.createTextNode(kind))
  }

  return element
}

/** Leert ein Element vollstaendig. */
export function leeren(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild)
  }
}

/* ==========================================================
   Formatierung — oesterreichische Schreibweise
   ========================================================== */

/**
 * Zahl als Euro-Betrag: 12.5 -> "12,50 €"
 * Intl uebernimmt Komma, Tausenderpunkt und Waehrungszeichen.
 */
export function euro(betrag) {
  return new Intl.NumberFormat('de-AT', {
    style: 'currency',
    currency: 'EUR',
  }).format(betrag ?? 0)
}

/** ISO-Zeitstempel als "24.08.2026" */
export function datum(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('de-AT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

/** ISO-Zeitstempel als "01:23" */
export function uhrzeit(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('de-AT', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Wandelt Benutzereingaben in eine Zahl.
 * Akzeptiert "12,50" genauso wie "12.50" - in Oesterreich tippt
 * niemand freiwillig einen Punkt.
 *
 * @returns {number|null}  null, wenn es keine brauchbare Zahl ist
 */
export function zahlAus(eingabe) {
  if (typeof eingabe !== 'string') return null
  const wert = parseFloat(eingabe.trim().replace(',', '.'))
  return Number.isFinite(wert) ? wert : null
}
