// ==UserScript==
// @name         ReSi_Einsatz_Tageszähler
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Tageszähler unter der Karte für gestartete eigene Einsätze, KTW und aktive Einsätze.
// @match        https://rettungssimulator.online/
// @noframes
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  const id = 'bobelle-resi-einsatz-tageszaehler';
  if (document.getElementById(id)) return;

  const storageKey = 'bobelle.resi.einsatz-tageszaehler';
  const ownListId = 'missions-container-own';
  const rowSelector = '.mission-list-mission';
  // Statusklassen der Einsatzsymbole für Anfahrt und vor Ort.
  const activeSelector = '.mission-list-icon-2, .mission-list-icon-3';
  const ktwPattern = /\b(?:krankentransport\p{L}*|intensiv(?:verlegung|transport)\p{L}*|patientenverlegung\p{L}*)\b/iu;
  const dayFormat = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit' });

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Im aktuellen Tab weiterzählen. */ }
  }

  function missionId(row) {
    const attribute = row.getAttribute('data-mission-id') ?? row.getAttribute('data-missionid') ?? row.getAttribute('data-id');
    if (/^\d+$/.test(attribute ?? '')) return attribute;
    const idMatch = row.id.match(/^(?:mission(?:[-_][a-z]+)*[-_]?)?(\d+)$/i);
    if (idMatch) return idMatch[1];
    for (const link of row.querySelectorAll('a[href]')) {
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) continue;
      const match = url.pathname.match(/^\/(?:mission|missionNew)\/(\d+)\/?$/i);
      if (match) return match[1];
    }
    return null;
  }

  const box = document.createElement('div');
  box.id = id;
  box.setAttribute('aria-label', 'ReSi Einsatz-Tageszähler');
  Object.assign(box.style, {
    order: '1', maxWidth: '100%', display: 'grid', gridTemplateColumns: 'max-content max-content', gap: '1px 20px',
    boxSizing: 'border-box', width: 'max-content', padding: '4px 9px 8px',
    border: 'none', background: 'transparent', color: '#707070', touchAction: 'none', userSelect: 'none',
    font: 'normal 10.38825px/1.25 system-ui, sans-serif', textShadow: 'none',
  });

  const values = ['Einsätze', 'KTW', 'Aktiv'].map(label => {
    const name = document.createElement('span');
    name.textContent = label;
    const value = document.createElement('strong');
    value.style.fontWeight = 'inherit';
    value.style.textAlign = 'left';
    value.textContent = '0';
    box.append(name, value);
    return value;
  });

  function isVisible(element) {
    return element.getClientRects().length > 0 &&
      getComputedStyle(element).visibility === 'visible' &&
      !element.closest('[hidden], [inert], [aria-hidden="true"]');
  }

  const panelPositionKey = id + '.panel-offset';
  const savedOffset = read(panelPositionKey);
  let offset = Number.isFinite(savedOffset?.x) && Number.isFinite(savedOffset?.y)
    ? savedOffset : { x: 0, y: 0 };
  let appliedOffset = { x: 0, y: 0 };
  let dragKeyHeld = false;
  let drag;

  function moveInPanel(requested) {
    const card = box.parentElement?.parentElement;
    if (!card || !box.isConnected) return;
    const frame = card.getBoundingClientRect();
    const bounds = box.getBoundingClientRect();
    const left = bounds.left - appliedOffset.x;
    const top = bounds.top - appliedOffset.y;
    const x = Math.max(frame.left - left, Math.min(requested.x, frame.right - left - bounds.width));
    const y = Math.max(frame.top - top, Math.min(requested.y, frame.bottom - top - bounds.height));
    appliedOffset = { x, y };
    box.style.transform = `translate(${x}px, ${y}px)`;
  }

  function finishDrag() {
    if (!drag) return;
    const pointerId = drag.id;
    drag = undefined;
    save(panelPositionKey, offset);
    box.style.cursor = dragKeyHeld ? 'grab' : '';
    if (box.hasPointerCapture(pointerId)) box.releasePointerCapture(pointerId);
  }

  function releaseDragKey() {
    dragKeyHeld = false;
    finishDrag();
    box.style.cursor = '';
  }

  window.addEventListener('keydown', event => {
    if (event.code !== 'KeyV' || event.ctrlKey || event.metaKey || event.altKey || !box.isConnected ||
        event.target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) return;
    dragKeyHeld = true;
    box.style.cursor = 'grab';
  }, { capture: true });
  window.addEventListener('keyup', event => {
    if (event.code === 'KeyV') releaseDragKey();
  });
  window.addEventListener('blur', releaseDragKey);

  box.addEventListener('pointerdown', event => {
    if (!dragKeyHeld || drag || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    box.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX - appliedOffset.x, y: event.clientY - appliedOffset.y };
    box.style.cursor = 'grabbing';
  });
  box.addEventListener('pointermove', event => {
    if (!dragKeyHeld || drag?.id !== event.pointerId) return;
    moveInPanel({ x: event.clientX - drag.x, y: event.clientY - drag.y });
    offset = appliedOffset;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    box.addEventListener(type, event => {
      if (drag?.id === event.pointerId) finishDrag();
    });
  }
  box.addEventListener('dblclick', () => {
    offset = { x: 0, y: 0 };
    moveInPanel(offset);
    save(panelPositionKey, offset);
  });

  function counterPanel() {
    if (location.pathname !== '/') return null;
    const card = document.getElementById('ad');
    if (!card || !isVisible(card)) return null;

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const graphics = /^(?:Weitere öffentliche .*Grafiken des Erstellers|Änderungsprotokoll\s*\[|In eigenem Set verwenden|Grafik löschen)/i;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (graphics.test(node.nodeValue.trim()) && isVisible(node.parentElement)) return null;
    }

    const missionDialogs = document.querySelectorAll('dialog[open] .choose-vehicle, .modal .choose-vehicle, [role="dialog"] .choose-vehicle');
    if ([...missionDialogs].some(isVisible)) return null;
    return card;
  }

  function mountInPanel(card) {
    let dock = card.querySelector(':scope > #bobelle-resi-counter-panel');
    if (!dock) {
      dock = document.createElement('section');
      dock.id = 'bobelle-resi-counter-panel';
      Object.assign(dock.style, {
        display: 'flex', flexDirection: 'column', alignItems: 'start',
        gap: '6px', padding: '10px 12px', boxSizing: 'border-box',
      });
      card.append(dock);
    }
    if (box.parentElement !== dock) dock.append(box);
  }

  function applyStatusFont() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!/\bMarken\b/u.test(node.nodeValue)) continue;
      const label = node.parentElement;
      const bounds = label.getBoundingClientRect();
      if (bounds.top < -2 || bounds.top > 100 || bounds.height > 120 || !isVisible(label)) continue;
      const style = getComputedStyle(label);
      Object.assign(box.style, {
        fontFamily: style.fontFamily,
        fontSize: Number.parseFloat(style.fontSize) * 0.69255 + 'px',
        fontWeight: 'normal',
        color: style.color,
      });
      return;
    }
  }

  let previousActive;
  let state;
  let unavailableIds = false;

  function sync() {
    const list = document.getElementById(ownListId);
    if (location.pathname !== '/' || !list) {
      releaseDragKey();
      box.remove();
      previousActive = undefined;
      return;
    }

    const today = dayFormat.format(new Date());
    const saved = read(storageKey) ?? state;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = dayFormat.format(yesterday);
    state = saved?.day === today ? saved : {
      day: today,
      started: {},
      yesterday: saved?.day === yesterdayKey ? saved.started : null,
    };

    const active = new Map();
    let activeCount = 0;
    let missingId = false;
    for (const row of list.querySelectorAll(rowSelector)) {
      if (!row.matches(activeSelector) && !row.querySelector(activeSelector)) continue;
      activeCount++;
      const key = missionId(row);
      if (key) active.set(key, ktwPattern.test(row.textContent) ? 'ktw' : 'einsatz');
      else missingId = true;
    }

    let changed = saved?.day !== today;
    if (previousActive) {
      for (const [key, type] of active) {
        if (previousActive.has(key) || Object.hasOwn(state.started, key)) continue;
        state.started[key] = type;
        changed = true;
      }
    }
    previousActive = active;
    if (changed) save(storageKey, state);
    if (missingId && !unavailableIds) {
      console.warn('[ReSi Einsatz-Tageszähler] Aktiver Einsatz ohne erkennbare Einsatz-ID.');
    }
    unavailableIds = missingId;

    const started = Object.values(state.started);
    const ktw = started.filter(type => type === 'ktw').length;
    for (const [index, value] of [started.length - ktw, ktw, activeCount].entries()) {
      if (values[index].textContent !== String(value)) values[index].textContent = String(value);
    }
    const prior = Object.values(state.yesterday ?? {});
    const priorKtw = prior.filter(type => type === 'ktw').length;
    box.title = 'Heute gestartete eigene Einsätze und Krankentransporte.\n' +
      (state.yesterday ? `Gestern: ${prior.length - priorKtw} Einsätze, ${priorKtw} KTW.\n` : '') +
      (missingId ? 'Mindestens eine Einsatz-ID fehlt. Die Tageszahlen können unvollständig sein.\n' : '') +
      'V gedrückt halten und ziehen. Doppelklick zum Zurücksetzen.';

    const card = counterPanel();
    if (!card) {
      releaseDragKey();
      box.remove();
      return;
    }

    mountInPanel(card);
    applyStatusFont();
    box.style.width = 'max-content';
    box.style.width = `${box.getBoundingClientRect().width * 2}px`;
    if (!drag) moveInPanel(offset);
  }

  sync();
  setInterval(sync, 1000);
})();