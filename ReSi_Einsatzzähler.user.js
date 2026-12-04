// ==UserScript==
// @name         ReSi_Einsatzzähler
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Zeigt die Live-Zähler für Einsätze und Freigaben unten in der Einsatzliste.
// @match        https://rettungssimulator.online/*
// @run-at       document-idle
// @noframes
// @grant        none
// ==/UserScript==
(() => {
  'use strict'
  // Die Spielanzeige bleibt die Quelle für beide Zähler.
  const missionFooter = document.createElement('span')
  missionFooter.dataset.resiMissionFooter = ''
  const missionFooterRoot = missionFooter.attachShadow({ mode: 'open' })
  missionFooterRoot.innerHTML = `
    <style>
      :host { position: absolute; inset-inline: 0; width: max-content; max-width: calc(100% - 16px); margin-inline: auto; bottom: 8px; z-index: 1;
        display: block; pointer-events: none; font: 400 12px/1.3 system-ui, sans-serif; }
      :host([data-movable]) { z-index: 10001; }
      :host([data-movable]) div { pointer-events: auto; cursor: grab; touch-action: none; user-select: none; }
      :host([data-dragging]) div { cursor: grabbing; }
      div { display: flex; flex-wrap: wrap; gap: 4px 12px; justify-content: center;
        padding: 5px 8px; border-radius: 8px; color-scheme: light dark;
        color: light-dark(#222, #eee); background: transparent; }
      b { display: inline-block; padding: 1px 5px; background: transparent; color: inherit; font-weight: normal;
        border-radius: 9px; font-variant-numeric: tabular-nums; }
    </style>
    <div><span>Einsätze <b></b></span><span>Freigaben <b></b></span></div>
  `
  const missionCounts = [...missionFooterRoot.querySelectorAll('b')]
  let missionPanel = null
  let originalPosition = ''
  let positionedMissionPanel = false

  // Anzeigegrenze aus der gewünschten Darstellung, solange ReSi kein Limit ausgibt.
  const defaultMissionLimit = 48

  function missionCards(list) {
    return [...list.querySelectorAll('.mission-list-mission[usermissionid]')]
  }

  function readTabCounter(tab, parts) {
    if (!tab) return null
    const pattern = new RegExp('^\\d+(?:\\s*/\\s*\\d+){' + (parts - 1) + '}$')
    const candidates = [...tab.querySelectorAll('*'), tab.nextElementSibling, tab].filter(Boolean)
    for (const candidate of candidates) {
      if (candidate !== tab && candidate.matches('.tab, .panel-expand')) continue
      const value = candidate.textContent.trim().replace(/^(?:Einsätze|Freigaben)\s*/, '')
      if (pattern.test(value)) return value.replace(/\s/g, '')
    }
    return null
  }

  function missionCounterValues(panel, own, shared) {
    const id = card => card.getAttribute('usermissionid')
    const ownCards = missionCards(own)
    const ownIds = new Set(ownCards.map(id))
    const sharedIds = new Set(missionCards(shared).map(id))
    const ownShared = new Set(ownCards.filter(card => sharedIds.has(id(card)) ||
      [...card.querySelectorAll('.mission-participation[data-tooltip]')].some(icon =>
        /einsatz freigegeben/i.test(icon.getAttribute('data-tooltip')))).map(id))
    const foreignShared = [...sharedIds].filter(missionId => !ownIds.has(missionId)).length
    return [
      readTabCounter(panel.querySelector('[tab="ownMissions"]'), 2) ?? ownIds.size + '/' + defaultMissionLimit,
      readTabCounter(panel.querySelector('[tab="sharedMissions"]'), 3) ??
        [ownShared.size, foreignShared, ownShared.size + foreignShared].join('/'),
    ]
  }

  function updateMissionFooter() {
    const detailRoute = /(?:^|\/)(?:missions?|einsaetze|einsatz)(?:\/|$)/i
    const panel = detailRoute.test(location.pathname) || detailRoute.test(location.hash.slice(1))
      ? null : document.querySelector('#missions.panel')
    const own = panel?.querySelector('#ownMissions #missions-container-own')
    const shared = panel?.querySelector('#sharedMissions #missions-container-shared')
    const show = Boolean(own && shared && panel.getClientRects().length)

    if (missionPanel !== (show ? panel : null) || (show && !missionFooter.isConnected)) {
      stopDrag()
      missionFooter.remove()
      if (missionPanel && positionedMissionPanel) missionPanel.style.position = originalPosition
      missionPanel = show ? panel : null
      positionedMissionPanel = false
      if (missionPanel) {
        originalPosition = panel.style.position
        positionedMissionPanel = getComputedStyle(panel).position === 'static'
        if (positionedMissionPanel) panel.style.position = 'relative'
        panel.append(missionFooter)
      }
    }
    if (!show) return
    const values = missionCounterValues(panel, own, shared)
    missionCounts[0].title = 'Eigene Einsätze / Limit'
    missionCounts[1].title = 'Eigene Freigaben / fremde Freigaben / gesamt (bei eigener Zählung)'
    for (const [index, value] of values.entries()) {
      if (missionCounts[index].textContent !== value) missionCounts[index].textContent = value
    }
    placeFooter()
  }
  const positionKey = 'resi-einsatzzaehler.position'
  let offset = { x: 0, y: 0 }
  try {
    const saved = JSON.parse(localStorage.getItem(positionKey))
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) offset = saved
  } catch {
    // Die Leiste bleibt auch ohne Browserspeicher verschiebbar.
  }

  let drag = null

  function placeFooter() {
    const bounds = missionPanel?.getBoundingClientRect() ?? {
      left: 0, top: 0, right: document.documentElement.clientWidth, bottom: window.innerHeight,
    }
    const base = missionFooter.getBoundingClientRect()
    const currentX = Number(missionFooter.dataset.x) || 0
    const currentY = Number(missionFooter.dataset.y) || 0
    const x = Math.max(bounds.left - base.left + currentX,
      Math.min(offset.x, bounds.right - base.right + currentX))
    const y = Math.max(bounds.top - base.top + currentY,
      Math.min(offset.y, bounds.bottom - base.bottom + currentY))
    missionFooter.dataset.x = String(x)
    missionFooter.dataset.y = String(y)
    missionFooter.style.transform = `translate(${x}px, ${y}px)`
  }

  function stopDrag() {
    if (!drag) return
    drag = null
    missionFooter.removeAttribute('data-dragging')
    try {
      localStorage.setItem(positionKey, JSON.stringify(offset))
    } catch {
      // Die aktuelle Position bleibt für diese Seite erhalten.
    }
  }

  function releaseV() {
    missionFooter.removeAttribute('data-movable')
    stopDrag()
  }

  function isV(event) {
    return event.code === 'KeyV' || event.key?.toLowerCase() === 'v'
  }

  window.addEventListener('keydown', event => {
    const target = event.composedPath()[0]
    if (!isV(event) || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        target?.isContentEditable || target?.matches?.('input, textarea, select')) return
    missionFooter.dataset.movable = ''
  }, true)
  window.addEventListener('keyup', event => {
    if (isV(event)) releaseV()
  }, true)
  window.addEventListener('blur', releaseV)

  window.addEventListener('pointerdown', event => {
    if (!missionFooter.isConnected || !missionFooter.hasAttribute('data-movable') || drag || event.button !== 0) return
    const rect = missionFooter.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) return
    event.preventDefault()
    event.stopPropagation()
    drag = {
      pointerId: event.pointerId, startX: event.clientX, startY: event.clientY,
      x: Number(missionFooter.dataset.x) || 0, y: Number(missionFooter.dataset.y) || 0,
    }
    missionFooter.dataset.dragging = ''
  }, true)
  window.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.pointerId) return
    offset = { x: drag.x + event.clientX - drag.startX, y: drag.y + event.clientY - drag.startY }
    placeFooter()
    offset = { x: Number(missionFooter.dataset.x), y: Number(missionFooter.dataset.y) }
  }, true)
  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, event => {
      if (event.pointerId === drag?.pointerId) stopDrag()
    }, true)
  }
  let pending = false
  function scheduleUpdate() {
    if (pending) return
    pending = true
    requestAnimationFrame(() => {
      pending = false
      updateMissionFooter()
    })
  }
  new MutationObserver(records => {
    if (records.some(record => record.target !== missionFooter)) scheduleUpdate()
  }).observe(document.body, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['class', 'hidden', 'aria-hidden', 'style', 'data-tooltip', 'usermissionid'],
  })
  for (const event of ['resize', 'popstate', 'hashchange']) {
    window.addEventListener(event, scheduleUpdate)
  }
  window.setInterval(() => {
    if (!document.hidden) scheduleUpdate()
  }, 1500)
  updateMissionFooter()
})()
