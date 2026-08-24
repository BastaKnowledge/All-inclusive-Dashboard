/**
 * ui.js — Bausteine der Oberfläche
 * =================================
 *
 * Hier liegen die Teile, aus denen jedes Modul seine Ansicht baut:
 * Karten mit farbigem Kopf, KPI-Reihen, Donut-Diagramme, Icons.
 *
 * Ein neues Modul muss dadurch keine Gestaltung erfinden — es ruft
 * karte(), kpiReihe() und donut() auf und sieht automatisch aus wie
 * der Rest.
 */

/* ==========================================================
   Elemente erzeugen
   ========================================================== */

/**
 * Erzeugt ein DOM-Element.
 *
 * Warum nicht innerHTML? Weil Text dort als HTML gelesen wird. Steht
 * in einer Notiz zufällig <script>, wird es ausgeführt. Das nennt sich
 * XSS und ist eine der häufigsten Web-Lücken. textContent kann das nicht.
 *
 * @param {string} tag
 * @param {object} [eigenschaften]  class, text, onClick, dataset …
 * @param {Array} [kinder]
 */
export function el(tag, eigenschaften = {}, kinder = []) {
  const element = document.createElement(tag)

  for (const [schluessel, wert] of Object.entries(eigenschaften)) {
    if (wert === null || wert === undefined || wert === false) continue

    if (schluessel === 'class') element.className = wert
    else if (schluessel === 'text') element.textContent = wert
    else if (schluessel === 'dataset') Object.assign(element.dataset, wert)
    else if (schluessel === 'style') element.setAttribute('style', wert)
    else if (schluessel.startsWith('on') && typeof wert === 'function') {
      element.addEventListener(schluessel.slice(2).toLowerCase(), wert)
    } else element.setAttribute(schluessel, wert)
  }

  for (const kind of kinder) {
    if (kind === null || kind === undefined || kind === false) continue
    element.append(kind instanceof Node ? kind : document.createTextNode(kind))
  }

  return element
}

/** Wie el(), aber für SVG. SVG braucht einen eigenen Namensraum. */
export function svgEl(tag, eigenschaften = {}, kinder = []) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [schluessel, wert] of Object.entries(eigenschaften)) {
    if (wert === null || wert === undefined || wert === false) continue
    element.setAttribute(schluessel, wert)
  }
  for (const kind of kinder) {
    if (kind) element.append(kind)
  }
  return element
}

/** Leert ein Element vollständig. */
export function leeren(element) {
  while (element.firstChild) element.removeChild(element.firstChild)
}

/* ==========================================================
   Icons
   ==========================================================
   Gezeichnete SVG-Pfade, einheitlich 24×24 mit Strichstärke 2.
   Emoji wären hier falsch: Sie sehen auf jedem Gerät anders aus,
   lassen sich nicht einfärben und passen zu keiner Strichstärke.
   Stil angelehnt an Lucide.
   ========================================================== */

const PFADE = {
  wallet: 'M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5M16 12h.01',
  chart: 'M3 3v16a2 2 0 0 0 2 2h16M7 16l4-6 4 3 5-7',
  kalender: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  raster: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  menue: 'M4 6h16M4 12h16M4 18h16',
  schliessen: 'M18 6 6 18M6 6l12 12',
  plus: 'M12 5v14M5 12h14',
  wolke: 'M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.34 8.5 4 4 0 0 0 7 16.5h10.5z',
  wolkeAus: 'M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.34 8.5 4 4 0 0 0 7 16.5h10.5zM2 2l20 20',
  aktualisieren: 'M21 12a9 9 0 1 1-3-6.7M21 3v6h-6',
  papierkorb: 'M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6',
}

/**
 * Erzeugt ein Icon.
 * @param {string} name    Schlüssel aus PFADE
 * @param {number} [groesse]
 */
export function icon(name, groesse = 16) {
  const d = PFADE[name]
  if (!d) {
    console.warn(`Icon '${name}' gibt es nicht`)
    return svgEl('svg')
  }

  return svgEl(
    'svg',
    {
      class: 'icon',
      width: groesse,
      height: groesse,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [svgEl('path', { d })],
  )
}

/* ==========================================================
   Karte
   ========================================================== */

/**
 * Eine Karte mit farbigem Kopf — der Grundbaustein des Dashboards.
 *
 * @param {object} optionen
 * @param {string} optionen.titel      erscheint in Versalien im Kopf
 * @param {string} [optionen.icon]     Iconname für den Kopf
 * @param {string} [optionen.variante] 'akzent' (cyan) oder 'neutral' (schiefer)
 * @param {number} [optionen.breite]   wie viele Rasterspalten, 1–4
 * @param {HTMLElement} [optionen.aktion]  Knopf rechts im Kopf
 * @param {Array} kinder               Inhalt des Kartenkörpers
 */
export function karte(optionen, kinder = []) {
  const { titel, icon: iconName, variante = 'neutral', breite = 1, aktion } = optionen

  return el('section', { class: `karte karte--${breite}` }, [
    el('header', { class: `karte-kopf karte-kopf--${variante}` }, [
      iconName && icon(iconName, 15),
      el('h2', { class: 'karte-titel', text: titel }),
      aktion,
    ]),
    el('div', { class: 'karte-koerper' }, kinder),
  ])
}

/* ==========================================================
   KPI-Reihe
   ========================================================== */

/**
 * Eine Reihe aus Kennzahlen mit dünnen Trennlinien — das Muster,
 * das im Vorbild jede zweite Karte füllt.
 *
 * @param {Array<{label: string, wert: string|number, ton?: string}>} eintraege
 *        ton: 'gut' | 'warnung' | 'fehler' für farbige Werte
 */
export function kpiReihe(eintraege) {
  return el(
    'div',
    { class: 'kpi-reihe' },
    eintraege.map((e) =>
      el('div', { class: 'kpi' }, [
        el('span', { class: 'kpi-label', text: e.label }),
        el('span', {
          class: e.ton ? `kpi-wert kpi-wert--${e.ton}` : 'kpi-wert',
          text: String(e.wert),
        }),
      ]),
    ),
  )
}

/* ==========================================================
   Donut
   ========================================================== */

/**
 * Donut-Diagramm mit Legende.
 *
 * Wann ein Donut zulässig ist: Teil-zum-Ganzen auf einen Blick, höchstens
 * sechs Segmente. Zum Vergleichen ähnlich großer Werte taugt er nicht —
 * Winkel schätzt niemand zuverlässig. Deshalb steht in der Legende immer
 * der Zahlenwert daneben, und deshalb ist die Legende Pflicht, nicht Zierde.
 *
 * Technisch: ein einziger Kreis pro Segment, gezeichnet über
 * stroke-dasharray und stroke-dashoffset. Keine Bibliothek nötig.
 *
 * @param {Array<{label: string, wert: number, farbe: string}>} segmente
 * @param {object} [optionen]
 * @param {string} [optionen.mitte]       große Zahl im Loch
 * @param {string} [optionen.mitteLabel]  kleiner Text darunter
 */
export function donut(segmente, optionen = {}) {
  const gesamt = segmente.reduce((s, seg) => s + seg.wert, 0)

  if (gesamt <= 0) {
    return el('p', { class: 'leer', text: 'Noch keine Daten für die Aufteilung.' })
  }

  const RADIUS = 42
  const UMFANG = 2 * Math.PI * RADIUS
  const LUECKE = 2 // 2px Abstand zwischen Segmenten, damit sie sich nicht berühren

  let versatz = 0
  const ringe = segmente
    .filter((seg) => seg.wert > 0)
    .map((seg) => {
      const anteil = seg.wert / gesamt
      const laenge = Math.max(anteil * UMFANG - LUECKE, 0.5)

      const kreis = svgEl('circle', {
        class: 'donut-segment',
        cx: 60,
        cy: 60,
        r: RADIUS,
        fill: 'none',
        stroke: seg.farbe,
        'stroke-width': 16,
        'stroke-dasharray': `${laenge} ${UMFANG - laenge}`,
        'stroke-dashoffset': -versatz,
      })

      // Gerätefreundlicher Tooltip beim Zeigen
      kreis.append(
        svgEl('title', {}, [
          document.createTextNode(`${seg.label}: ${Math.round(anteil * 100)} %`),
        ]),
      )

      versatz += anteil * UMFANG
      return kreis
    })

  const grafik = svgEl(
    'svg',
    {
      class: 'donut',
      viewBox: '0 0 120 120',
      role: 'img',
      'aria-label':
        'Aufteilung: ' +
        segmente
          .filter((s) => s.wert > 0)
          .map((s) => `${s.label} ${Math.round((s.wert / gesamt) * 100)} Prozent`)
          .join(', '),
    },
    [
      // Grundring, damit auch bei wenig Daten ein Kreis zu sehen ist
      svgEl('circle', {
        cx: 60, cy: 60, r: RADIUS, fill: 'none',
        stroke: 'var(--linie-zart)', 'stroke-width': 16,
      }),
      ...ringe,
    ],
  )

  const mitte = optionen.mitte
    ? el('div', { class: 'donut-mitte' }, [
        el('span', { class: 'donut-mitte-wert', text: optionen.mitte }),
        optionen.mitteLabel &&
          el('span', { class: 'donut-mitte-label', text: optionen.mitteLabel }),
      ])
    : null

  // Legende mit Zahlenwert. Pflicht, nicht Zierde: Drei der sechs
  // Reihenfarben liegen auf Weiß unter 3:1 Kontrast — die Beschriftung
  // ist das, was sie trotzdem unterscheidbar macht.
  const legende = el(
    'ul',
    { class: 'legende' },
    segmente.map((seg) =>
      el('li', { class: seg.wert > 0 ? 'legende-eintrag' : 'legende-eintrag legende-eintrag--leer' }, [
        el('span', { class: 'legende-marke', style: `background:${seg.farbe}` }),
        el('span', { class: 'legende-label', text: seg.label }),
        el('span', {
          class: 'legende-wert zahl',
          text: gesamt > 0 ? `${Math.round((seg.wert / gesamt) * 100)} %` : '–',
        }),
      ]),
    ),
  )

  return el('div', { class: 'donut-block' }, [
    el('div', { class: 'donut-huelle' }, [grafik, mitte]),
    legende,
  ])
}

/* ==========================================================
   Formatierung — österreichische Schreibweise
   ========================================================== */

export function euro(betrag) {
  return new Intl.NumberFormat('de-AT', {
    style: 'currency',
    currency: 'EUR',
  }).format(betrag ?? 0)
}

/** Euro ohne Nachkommastellen — für große Zahlen in KPI-Kacheln. */
export function euroKurz(betrag) {
  return new Intl.NumberFormat('de-AT', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(betrag ?? 0)
}

export function datum(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('de-AT', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  })
}

export function uhrzeit(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('de-AT', {
    hour: '2-digit', minute: '2-digit',
  })
}

/**
 * Wandelt Benutzereingaben in eine Zahl.
 * Akzeptiert "12,50" wie "12.50" — in Österreich tippt niemand
 * freiwillig einen Punkt.
 * @returns {number|null}
 */
export function zahlAus(eingabe) {
  if (typeof eingabe !== 'string') return null
  const wert = parseFloat(eingabe.trim().replace(',', '.'))
  return Number.isFinite(wert) ? wert : null
}
