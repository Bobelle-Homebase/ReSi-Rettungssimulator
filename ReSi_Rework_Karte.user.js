// ==UserScript==
// @name         ReSi_Rework_Karte
// @namespace    Bobelle-ReSi
// @version      1.0.0
// @author       Design by Bobelle™
// @description  Leert die Rework-Karte einschließlich des GitHub-Links und entfernt ihren Rahmen.
// @match        https://rettungssimulator.online/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function() {
    document.getElementById('ad').querySelector('div').innerHTML = '';
    document.getElementById('ad').classList.remove('rework-border');
})();