// ==UserScript==
// @name         ReSi_Münzen_Zähler
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Anzeige unter der Karte für beobachtete Münzeinnahmen, Ausgaben und Bilanz.
// @match        https://rettungssimulator.online/
// @noframes
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(() => {
  'use strict';

  const id = 'bobelle-resi-muenzen';
  if (document.getElementById(id)) return;

  const dataKey = 'bobelle.resi.muenzen.tag';
  const number = new Intl.NumberFormat('de-DE');
  const date = new Intl.DateTimeFormat('sv-SE', { year: 'numeric', month: '2-digit', day: '2-digit' });
  const coins = /(?:^|[^\d.])((?:\d{1,3}(?:[.\x20\u00a0\u202f]\d{3})+|\d+))\s+Münzen\b/gu;

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Anzeige bleibt verfügbar. */ }
  }

  const box = document.createElement('div');
  box.id = id;
  const root = box.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host { display: block; order: 0; max-width: 100%; }
      section {
        box-sizing: border-box; display: flex; justify-content: space-around;
        gap: 6px; width: max-content; max-width: 100%; padding: 4px 9px;
        border: none; background: transparent; color: #707070; text-shadow: none;
        font: 12.15px/1.2 system-ui, sans-serif; text-align: center; cursor: inherit; touch-action: none; user-select: none;
      }
      strong { display: block; font-weight: inherit; }
      .plus { color: #078523; }
      .minus { color: #c23838; }
    </style>
    <section aria-label="Beobachtete Münzbewegungen heute"
      title="V gedrückt halten und ziehen. Doppelklick zum Zurücksetzen.">
      <span>Bilanz<strong id="net">–</strong></span>
      <span>Ein<strong id="in" class="plus">–</strong></span>
      <span>Aus<strong id="out" class="minus">–</strong></span>
    </section>
  `;

  const panel = root.querySelector('section');
  const net = root.getElementById('net');
  const income = root.getElementById('in');
  const expense = root.getElementById('out');

  // Die Spielleiste zeigt zuerst den anderen Münzwert und danach den
  // persönlichen Münzstand unmittelbar vor den Marken.
  function readBalance() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!/\bMarken\b/.test(node.nodeValue)) continue;

      for (let bar = node.parentElement; bar && bar !== document.body; bar = bar.parentElement) {
        const bounds = bar.getBoundingClientRect();
        if (!bounds.height || bounds.height > 120 || bounds.top < -2 || bounds.top > 100) continue;
        if (getComputedStyle(bar).visibility !== 'visible') continue;

        const texts = [bar.innerText, bar.textContent];
        const last = texts.map(value => {
          const beforeTokens = value?.split(/\bMarken\b/u, 1)[0] ?? '';
          return [...beforeTokens.matchAll(coins)].at(-1);
        }).find(Boolean);
        if (!last) continue;
        const balance = Number(last[1].replace(/[.\s]/gu, ''));
        if (Number.isSafeInteger(balance)) return { balance, label: node.parentElement };
      }
    }
    return null;
  }

  let state = read(dataKey);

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

  function update() {
    const card = counterPanel();
    if (!card) {
      releaseDragKey();
      box.remove();
      return;
    }
    if (document.hidden) return;
    const reading = readBalance();
    if (!reading) {
      net.textContent = '–';
      net.className = '';
      income.textContent = '–';
      expense.textContent = '–';
      box.title = 'Münzstand in der ReSi-Statusleiste noch nicht erkannt.';
      mountInPanel(card);
      if (!drag) moveInPanel(offset);
      return;
    }
    box.removeAttribute('title');

    const today = date.format(new Date());
    const saved = read(dataKey) ?? state;
    if (saved?.day !== today || !['balance', 'in', 'out'].every(key => Number.isSafeInteger(saved[key]))) {
      state = { day: today, balance: reading.balance, in: 0, out: 0 };
      save(dataKey, state);
    } else {
      const change = reading.balance - saved.balance;
      state = {
        day: today,
        balance: reading.balance,
        in: saved.in + Math.max(0, change),
        out: saved.out + Math.max(0, -change),
      };
      if (change) save(dataKey, state);
    }

    const total = state.in - state.out;
    net.textContent = (total < 0 ? '▼ −' : total > 0 ? '▲ +' : '') + number.format(Math.abs(total));
    net.className = total < 0 ? 'minus' : total > 0 ? 'plus' : '';
    income.textContent = '+' + number.format(state.in);
    expense.textContent = '−' + number.format(state.out);

    const font = getComputedStyle(reading.label);
    Object.assign(panel.style, {
      fontFamily: font.fontFamily,
      fontSize: Number.parseFloat(font.fontSize) * 0.81 + 'px',
      fontWeight: font.fontWeight,
      color: font.color,
    });
    mountInPanel(card);
    panel.style.width = 'max-content';
    const compactWidth = panel.getBoundingClientRect().width;
    // Die bisherige Grundbreite enthielt zwei zusätzliche Abstände von je 6 px.
    const previousBaseWidth = compactWidth + 12;
    panel.style.width = `${compactWidth + previousBaseWidth / 2}px`;
    if (!drag) moveInPanel(offset);
  }

  window.addEventListener('popstate', update);
  window.addEventListener('pageshow', update);
  window.navigation?.addEventListener('currententrychange', update);
  update();
  setInterval(update, 2000);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('resize', update);
})();