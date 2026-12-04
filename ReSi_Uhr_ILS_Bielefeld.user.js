// ==UserScript==
// @name         ReSi_Uhr_ILS_Bielefeld
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Zeigt die Uhrzeit und ILS Bielefeld unten im Bereich Anrufe an.
// @match        *://rettungssimulator.online/*
// @match        https://www.rettungssimulator.online.de/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(() => {
  'use strict';

  const id = 'bobelle-anrufe-uhr';
  if (document.getElementById(id)) return;

  const style = document.createElement('style');
  style.textContent = `
    #calls[data-bobelle-uhr] {
      display: flex;
      flex-direction: column;
    }

    #bobelle-anrufe-uhr {
      display: flex;
      flex: 0 0 auto;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 0.35em;
      margin-block-start: auto;
      padding: 8px 6px;
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
    }
  `;
  document.head.append(style);

  const footer = document.createElement('div');
  footer.id = id;

  const time = document.createElement('time');
  const icon = document.createElement('i');
  icon.className = 'far fa-clock';
  icon.setAttribute('aria-hidden', 'true');
  const name = document.createElement('strong');
  name.textContent = 'ILS Bielefeld';
  footer.append(time, icon, name);

  function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const value = hours + ':' + minutes;
    if (time.dateTime === value) return;
    time.dateTime = value;
    time.textContent = value;
  }

  function mount() {
    const calls = document.getElementById('calls');
    if (!calls || calls.lastElementChild === footer) return;
    calls.setAttribute('data-bobelle-uhr', '');
    calls.append(footer);
  }

  const observer = new MutationObserver(mount);
  observer.observe(document.body, { childList: true, subtree: true });
  mount();
  updateClock();
  setInterval(updateClock, 1000);
})();