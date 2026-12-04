// ==UserScript==
// @name         ReSi_AAO_Einheitliche_Buttons
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Gleich große AAO-Buttons mit Zeilenumbruch und farbiger Organisationsmarkierung.
// @match        https://rettungssimulator.online/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict'

  // Jede Kategorie hat eine Hintergrundfarbe und eine Liste vollständiger Buttonnamen.
  // Neue Kategorien einfach nach dem Muster „Sonderfahrzeuge“ ergänzen.
  const EIGENE_ZUORDNUNGEN = {
    Feuerwehr: {
      farbe: '#F70000',
      buttons: [
        'Führungsfahrzeug', 'ELW 1', 'ELW 2', 'KdoW', 'MZF',
        'Hubrettungsfahrzeug', 'TMF', 'Rüstwagen', 'Rüstwagen Kran', 'KEF',
        'MTW', 'MTW Logistik', 'MTW Versorgung', 'MTW UAV Drohne',
        'GW Schlauch', 'GW Atemschutz', 'GW A/S', 'GW Gefahrgut', 'GW Höhenrettung',
        'GW CBRN ErkKW', 'GW Messtechnik', 'GW DekonP', 'GW Öl/Umwelt',
        'GW ÖWSF', 'GW Tierrettung', 'GW UAS Drohne',
        'WLF', 'WLF Kran', 'AB Einsatzleitung', 'AB Rüstmaterial', 'AB Tank',
        'AB Atemschutz', 'AB A/S', 'AB Gefahrgut', 'AB Dekon P', 'AB Öl/Umwelt', 'AB Schlauch', 'AB UAV Drohne', 'Einsatzaufklärung',
      ],
    },
    Polizei: {
      farbe: '#b6d3fa',
      buttons: [],
    },
    Landespolizei: {
      farbe: '#006F43',
      buttons: [],
    },
    Bundespolizei: {
      farbe: '#005A8C',
      buttons: [],
    },
    SEG: {
      farbe: '#ffc399',
      buttons: [],
    },
    THW: {
      farbe: '#a3dba0',
      buttons: [],
    },
    Wasserrettung: {
      farbe: '#9bdfdf',
      buttons: [],
    },
    Luftrettung: {
      farbe: '#F3C200',
      buttons: [],
    },
    Rettungsdienst: {
      farbe: '#ffdf80',
      buttons: [],
    },
    Sonderfahrzeuge: {
      farbe: '#d9c2f2',
      buttons: [],
    },
  }

  const manualCategories = new Map(Object.entries(EIGENE_ZUORDNUNGEN).flatMap(([name, settings]) =>
    settings.buttons.map(label => [normalizeName(label), name])))

  const marker = 'data-resi-aao-tile'
  const categoryMarker = 'data-resi-aao-category'
  const labelMarker = 'data-resi-aao-label'
  const selector = `[${marker}]`
  const resetLabel = /^(?:reset\s*aao|aao)\s*zurück\s*setzen$/i
  const control = 'button, a, [role="button"], [onclick], [tabindex="0"]'
  let tiles = []
  let pending = false

  const style = document.createElement('style')
  style.textContent = `
    ${selector}, ${selector} * {
      white-space: normal !important;
      overflow-wrap: anywhere !important;
      text-overflow: clip !important;
      -webkit-line-clamp: unset !important;
    }
    ${selector} {
      box-sizing: border-box !important;
      align-self: start !important;
      block-size: var(--resi-aao-height, auto) !important;
      min-block-size: 36px !important;
      max-block-size: none !important;
      inline-size: var(--resi-aao-width) !important;
    }
    ${selector}[${categoryMarker}],
    ${selector}[${categoryMarker}] [${labelMarker}] {
      background: var(--resi-aao-fill) !important;
      color: var(--resi-aao-text, #232323) !important;
    }
    ${selector}[${categoryMarker}]:hover,
    ${selector}[${categoryMarker}]:hover [${labelMarker}] {
      background: color-mix(in srgb, var(--resi-aao-fill), var(--resi-aao-text) 5%) !important;
    }
    ${selector} :is(button, a, [role="button"]) {
      box-sizing: border-box !important;
      min-width: 0 !important;
      min-height: 100% !important;
      height: auto !important;
    }
    ${selector} :is(span, div, label) {
      min-inline-size: 0 !important;
      max-block-size: none !important;
    }
  `
  document.head.append(style)

  function visible(element) {
    const bounds = element.getBoundingClientRect()
    return bounds.width > 0 && bounds.height > 0
  }

  function findTiles() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!/reset|aao|zurück/i.test(node.data)) continue
      const label = node.parentElement
      if (!label) continue

      let item = label
      for (let depth = 0; item?.parentElement && depth < 6; depth += 1, item = item.parentElement) {
        if (!resetLabel.test(item.textContent.replace(/[\[\]✓✔]/g, '').trim()) || !visible(item)) continue
        const siblings = [...item.parentElement.children].filter(sibling =>
          sibling.tagName === item.tagName && sibling.textContent.trim() && visible(sibling))
        if (siblings.length < 4) continue
        const clickable = siblings.filter(sibling => sibling.matches(control) || sibling.querySelector(control))
        const matching = clickable.includes(item) && clickable.length >= 4
          ? clickable
          : siblings.filter(sibling => [...item.classList].some(name => sibling.classList.contains(name)))
        if (matching.length >= 4 && matching.includes(item)) return matching
      }
    }
    return []
  }

  function normalizeName(label) {
    return label.trim().replace(/^[\s✓✔]+/, '').replace(/^\d+\s*(?=\p{L})/u, '')
      .replace(/\s+/g, ' ').toLocaleLowerCase('de-DE')
  }

  function categoryFor(label) {
    const name = normalizeName(label)
    if (manualCategories.has(name)) return manualCategories.get(name)
    const specificMatches = [
      ['Landespolizei', /landespolizei/],
      ['Bundespolizei', /bundespolizei/],
      ['SEG', /\bseg\b|schnell[- ]?einsatzgruppe/],
      ['THW', /\bthw\b|technisches hilfswerk/],
      ['Wasserrettung', /wasserrettung|seenotrettung|\bdlrg\b/],
      ['Luftrettung', /luftrettung|rettungshubschrauber|\b(?:rth|ith)\b/],
    ].filter(([, pattern]) => pattern.test(name))
    if (specificMatches.length) return specificMatches.length === 1 ? specificMatches[0][0] : null

    const matches = [
      ['Feuerwehr', /feuerwehr|lösch(?:fahrzeug|zug)|drehleiter|^\s*\d*\s*(?:hlf|tlf|lf|klf)[ -]?\d*\b/i],
      ['Polizei', /polizei|\bfu\s?stw\b|\bzpkw\b/i],
      ['Rettungsdienst', /rettungs(?:dienst|wagen|hubschrauber)|notarzt|\b(?:rtw|nef|rth)\b/i],
    ].filter(([, pattern]) => pattern.test(name))
    return matches.length === 1 ? matches[0][0] : null
  }

  function categoryStyle(category) {
    const color = EIGENE_ZUORDNUNGEN[category]?.farbe
    if (typeof color !== 'string' || !/^#[\da-f]{6}$/i.test(color)) return null
    const channels = color.slice(1).match(/../g).map(channel => {
      const value = Number.parseInt(channel, 16) / 255
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    })
    const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
    return { color, text: luminance > 0.179 ? '#000000' : '#ffffff' }
  }

  function markLabels(tile) {
    const walker = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!/\p{L}/u.test(node.data)) continue
      for (let label = node.parentElement; label && label !== tile; label = label.parentElement) {
        label.setAttribute(labelMarker, '')
      }
    }
  }

  function clear(tile) {
    tile.removeAttribute(marker)
    tile.removeAttribute(categoryMarker)
    for (const label of tile.querySelectorAll(`[${labelMarker}]`)) label.removeAttribute(labelMarker)
    tile.style.removeProperty('--resi-aao-fill')
    tile.style.removeProperty('--resi-aao-text')
    tile.style.removeProperty('--resi-aao-width')
    tile.style.removeProperty('--resi-aao-height')
  }

  function resizeTiles() {
    for (const tile of tiles) clear(tile)
    tiles = findTiles()
    if (!tiles.length) return
    const width = Math.floor(Math.min(...tiles.map(tile => tile.getBoundingClientRect().width)))
    if (width < 35) return

    for (const tile of tiles) {
      tile.style.setProperty('--resi-aao-width', `${width}px`)
      tile.setAttribute(marker, '')
      const category = categoryFor(tile.textContent)
      const colors = category && categoryStyle(category)
      if (colors) {
        tile.setAttribute(categoryMarker, category)
        tile.style.setProperty('--resi-aao-fill', colors.color)
        tile.style.setProperty('--resi-aao-text', colors.text)
        markLabels(tile)
      }
    }
    const height = Math.ceil(Math.max(...tiles.map(tile =>
      Math.max(tile.getBoundingClientRect().height, tile.scrollHeight))))
    for (const tile of tiles) tile.style.setProperty('--resi-aao-height', `${height}px`)
  }

  function schedule() {
    if (pending) return
    pending = true
    requestAnimationFrame(() => {
      pending = false
      resizeTiles()
    })
  }

  const observer = new MutationObserver(schedule)
  observer.observe(document.body, { childList: true, subtree: true, characterData: true })
  window.addEventListener('resize', schedule)
  document.fonts?.ready.then(schedule)
  schedule()
})()