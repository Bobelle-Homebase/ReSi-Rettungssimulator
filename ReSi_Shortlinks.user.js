// ==UserScript==
// @name         ReSi_Shortlinks
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Schnellzugriff auf Forum und Verband unten im Funkfenster.
// @match        https://rettungssimulator.online/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict'

  const containerId = 'bobelle-shortlinks-margin50'
  if (document.getElementById(containerId)) return

  const links = [
    { label: 'Forum', href: 'https://forum.rettungssimulator.online/', color: '#1769a6' },
    { label: 'Verband', href: 'https://rettungssimulator.online/association/6#associationMembers', color: '#9e4c0e' },
    // Hier kannst du später einen dritten Link ergänzen.
  ]

  const nav = document.createElement('nav')
  nav.id = containerId
  nav.setAttribute('aria-label', 'ReSi-Schnellzugriffe')
  const root = nav.attachShadow({ mode: 'open' })
  root.innerHTML = `
    <style>
      :host {
        position: absolute;
        inset-inline: 8px;
        inset-block-end: 14px;
        display: block;
      }

      ul {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 6px 8px;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      li {
        flex: 1 1 82px;
        max-width: 150px;
        min-width: 0;
      }

      a {
        display: grid;
        place-items: center;
        box-sizing: border-box;
        min-height: 32px;
        padding: 5px 9px;
        border-radius: 20px;
        background: var(--link-color);
        color: #fff;
        font: 650 12px/1.25 system-ui, sans-serif;
        text-align: center;
        text-decoration: none;
        overflow-wrap: anywhere;
      }

      small {
        display: block;
        margin-block-start: 6px;
        font: 600 10px/1.35 system-ui, sans-serif;
        text-align: center;
      }

      a:hover { text-decoration: underline; }
      a:focus-visible {
        outline: 2px solid var(--bs-body-color, currentColor);
        outline-offset: 2px;
      }
    </style>
    <ul></ul>
    <small>Design by Bobelle©</small>
  `

  const list = root.querySelector('ul')
  for (const { label, href, color } of links) {
    const item = document.createElement('li')
    const anchor = document.createElement('a')
    anchor.textContent = label
    anchor.href = href
    anchor.target = '_blank'
    anchor.rel = 'noopener noreferrer'
    anchor.style.setProperty('--link-color', color)
    item.append(anchor)
    list.append(item)
  }

  function findFunkPanel(calls) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const callsBounds = calls.getBoundingClientRect()
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      if (text.nodeValue.trim() !== 'Funk') continue

      // Das Funkfenster liegt direkt unter Anrufe in derselben Spalte.
      for (let panel = text.parentElement; panel && panel !== document.body; panel = panel.parentElement) {
        if (panel.contains(calls)) break
        const bounds = panel.getBoundingClientRect()
        if (bounds.height >= 70 &&
            Math.abs(bounds.left - callsBounds.left) <= 12 &&
            Math.abs(bounds.right - callsBounds.right) <= 12 &&
            Math.abs(bounds.top - callsBounds.bottom) <= 36) {
          return panel
        }
      }
    }
    return null
  }

  let panel
  let originalPadding
  const reserveSpace = new ResizeObserver(() => {
    if (!panel || nav.parentElement !== panel) return
    panel.style.paddingBlockEnd = `max(${originalPadding}, ${nav.offsetHeight + 18}px)`
  })
  reserveSpace.observe(nav)

  function mount() {
    const calls = document.getElementById('calls')
    if (!calls) return
    if (panel?.isConnected && nav.parentElement === panel) return

    const nextPanel = findFunkPanel(calls)
    if (!nextPanel) return
    if (panel !== nextPanel) {
      panel = nextPanel
      const style = getComputedStyle(panel)
      originalPadding = style.paddingBlockEnd
      if (style.position === 'static') panel.style.position = 'relative'
    }
    panel.append(nav)
  }

  let mountScheduled = false
  function scheduleMount() {
    if (mountScheduled || nav.isConnected) return
    mountScheduled = true
    requestAnimationFrame(() => {
      mountScheduled = false
      mount()
    })
  }

  const observer = new MutationObserver(scheduleMount)
  observer.observe(document.body, { childList: true, subtree: true, characterData: true })
  window.addEventListener('resize', scheduleMount)
  window.addEventListener('load', scheduleMount, { once: true })
  mount()
})()