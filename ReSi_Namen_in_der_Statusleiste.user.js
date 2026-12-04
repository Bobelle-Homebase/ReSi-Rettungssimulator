// ==UserScript==
// @name         ReSi_Namen_in_der_Statusleiste
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Zeigt einen eigenen Namen in der Statusleiste an.
// @match        https://rettungssimulator.online/*
// @grant        none
// @run-at       document-end
// ==/UserScript==

(() => {
  'use strict';

  const anzeigename = '';

  function namenAnzeigen() {
    const brand = document.querySelector('div.brand');
    if (brand && brand.textContent !== anzeigename) {
      brand.textContent = anzeigename;
    }
  }

  namenAnzeigen();

  const observer = new MutationObserver(namenAnzeigen);
  observer.observe(document.body, {
    childList: true,
    characterData: true,
    subtree: true,
  });
})();